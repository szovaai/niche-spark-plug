import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pause, Play, ShieldCheck, Square } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import {
  RUN_MODES, AUTOMATION_LOCK_REASON, canTransition, planRun, runSpend, validCeiling,
  type PlaybookRun, type RunAction, type RunMode, type RunStatus,
} from "@/lib/execution";
import { DIGITAL_PRODUCT_PLAYBOOK as PB, type StepState } from "@/lib/playbooks";

const STATUS_LABEL: Record<RunStatus, string> = { active: "Active", paused: "Paused", cancelled: "Cancelled", completed: "Completed" };
const EVENT_LABEL: Record<string, string> = {
  "playbook_run.started": "Run started", "playbook_run.paused": "Run paused", "playbook_run.active": "Run resumed",
  "playbook_run.cancelled": "Run cancelled", "playbook_run.completed": "Run completed",
  "playbook_run.mode_changed": "Mode changed", "playbook_run.ceiling_changed": "Spending ceiling changed",
  "playbook_run.step_approved": "Step approved",
};

function describeAction(a: RunAction): string {
  switch (a.kind) {
    case "paused": return "The run is paused. Nothing moves until you resume it.";
    case "cancelled": return "This run was cancelled. Start a new run to continue.";
    case "completed": return "This run is complete.";
    case "all_steps_done": return "Every step is done. You can mark the run complete.";
    case "version_mismatch": return "This run uses an older playbook. Cancel it and start a new planning run; no steps are authorized.";
    case "execution_locked": return `Step ${a.step.order} (${a.step.title}) requires generation. Automatic execution is locked; this approval has not started or paid for any work.`;
    case "approve": return `Waiting for your approval to start step ${a.step.order}: ${a.step.title}.`;
    case "ceiling": return `Step ${a.step.order} (${a.step.title}) uses credits, and this run has used ${a.spent} of its ${a.ceiling}-credit ceiling. Raise the ceiling to continue.`;
    case "work": return `Suggested manual step ${a.step.order}: ${a.step.title}. No job has been started.`;
  }
}

export default function RunPanel({ projectId, state }: { projectId: string; state: Record<string, StepState> }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [mode, setMode] = useState<RunMode>("guided");
  const [ceiling, setCeiling] = useState("0");

  const runQuery = useQuery({
    queryKey: ["playbook-run", projectId],
    queryFn: async () => {
      const { data: run, error } = await supabase
        .from("playbook_runs").select("id, mode, status, credit_ceiling, playbook_version, created_at, ended_at")
        .eq("project_id", projectId).order("created_at", { ascending: false }).limit(1).maybeSingle();
      if (error) throw error;
      if (!run) return { run: null, approved: [] as string[], spent: 0, failed: 0 };
      let taskQuery = supabase.from("nova_tasks").select("status, credit_cost").eq("project_id", projectId).gte("created_at", run.created_at);
      if (run.ended_at) taskQuery = taskQuery.lte("created_at", run.ended_at);
      const [approvals, tasks] = await Promise.all([
        supabase.from("playbook_run_approvals").select("step_id").eq("run_id", run.id),
        taskQuery.limit(1000),
      ]);
      if (approvals.error || tasks.error) throw approvals.error ?? tasks.error;
      if (tasks.data.length >= 1000) throw new Error("Task history exceeds the planning summary limit; no spending decision can be made.");
      return { run, approved: approvals.data.map((a) => a.step_id), ...runSpend(tasks.data) };
    },
  });

  const events = useQuery({
    queryKey: ["playbook-run-events", projectId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("audit_logs").select("id, action, details, created_at")
        .eq("project_id", projectId).like("action", "playbook_run.%")
        .order("created_at", { ascending: false }).limit(10);
      if (error) throw error;
      return data;
    },
  });

  const run = runQuery.data?.run ?? null;
  const open = run && (run.status === "active" || run.status === "paused");
  useEffect(() => { if (run && open) setCeiling(String(run.credit_ceiling)); }, [run?.id, run?.credit_ceiling, open]); // eslint-disable-line react-hooks/exhaustive-deps

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["playbook-run", projectId] });
    qc.invalidateQueries({ queryKey: ["playbook-run-events", projectId] });
  };
  const log = async (action: string, details: Record<string, string | number>) => {
    // Best effort: the activity list must never block the action itself.
    await supabase.from("audit_logs").insert({ user_id: user!.id, project_id: projectId, action, entity_type: "playbook_run", details });
  };
  const onError = (e: unknown) => toast.error(
    typeof e === "object" && e && "code" in e && (e as { code: string }).code === "23505"
      ? "This business already has an open run."
      : "That did not save. Try again.",
  );

  const start = useMutation({
    mutationFn: async () => {
      const credit_ceiling = Number(ceiling);
      if (!validCeiling(credit_ceiling) || credit_ceiling !== 0) throw new Error("Automatic spending locked");
      const { error } = await supabase.from("playbook_runs").insert({
        project_id: projectId, user_id: user!.id, playbook_id: PB.id, playbook_version: PB.version, mode, credit_ceiling,
      });
      if (error) throw error;
      await log("playbook_run.started", { mode, credit_ceiling });
    },
    onSuccess: () => { toast.success("Run started."); refresh(); },
    onError,
  });

  const update = useMutation({
    mutationFn: async (change: { status?: RunStatus; mode?: RunMode; credit_ceiling?: number }) => {
      if (change.status && !canTransition(run!.status as RunStatus, change.status)) throw new Error("transition");
      if (change.status === "completed") throw new Error("Asset verification required");
      if (change.credit_ceiling !== undefined && change.credit_ceiling !== 0) throw new Error("Automatic spending locked");
      const { data, error } = await supabase.from("playbook_runs").update(change).eq("id", run!.id).eq("status", run!.status).select("id").single();
      if (error || !data) throw error ?? new Error("Run changed; refresh and try again");
      if (change.status) await log(`playbook_run.${change.status}`, {});
      if (change.mode) await log("playbook_run.mode_changed", { mode: change.mode });
      if (change.credit_ceiling !== undefined) await log("playbook_run.ceiling_changed", { credit_ceiling: change.credit_ceiling });
    },
    onSuccess: () => { toast.success("Saved."); refresh(); },
    onError,
  });

  const approve = useMutation({
    mutationFn: async (stepId: string) => {
      const { error } = await supabase.from("playbook_run_approvals").insert({ run_id: run!.id, step_id: stepId, user_id: user!.id });
      if (error && error.code !== "23505") throw error;
      await log("playbook_run.step_approved", { step: PB.steps.find((s) => s.id === stepId)?.title ?? stepId });
    },
    onSuccess: () => { toast.success("Step approved."); refresh(); },
    onError,
  });

  if (runQuery.isError) return <Card><CardContent className="p-5 text-sm text-destructive">Could not load this business's run. Refresh to try again.</CardContent></Card>;
  if (!runQuery.data) return <Card><CardContent className="p-5 text-sm text-muted-foreground">Loading run…</CardContent></Card>;

  const action = run ? planRun(PB, run as PlaybookRun, state, runQuery.data.approved, runQuery.data.spent) : null;
  const ceilingNumber = Number(ceiling);
  const busy = start.isPending || update.isPending || approve.isPending;

  const modePicker = (value: RunMode, onChange: (m: RunMode) => void, id: string) => (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-sm font-medium">Mode</label>
      <Select value={value} onValueChange={(v) => onChange(v as RunMode)} disabled={busy}>
        <SelectTrigger id={id}><SelectValue /></SelectTrigger>
        <SelectContent>{RUN_MODES.map((m) => <SelectItem key={m.id} value={m.id}>{m.label}</SelectItem>)}</SelectContent>
      </Select>
      <p className="text-xs text-muted-foreground">{RUN_MODES.find((m) => m.id === value)!.description}</p>
    </div>
  );
  const ceilingField = (id: string) => (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-sm font-medium">Spending ceiling (credits)</label>
      <Input id={id} type="number" inputMode="numeric" min={0} max={0} step={1} value={ceiling} disabled />
      <p className="text-xs text-muted-foreground">
        Automatic spending is locked at 0 for new runs. Manual tool usage is separate and is not capped by this planning run.
      </p>
    </div>
  );

  return (
    <Card data-testid="run-panel">
      <CardContent className="p-5 space-y-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Run</h2>
          {run && <Badge variant={run.status === "active" ? "default" : "secondary"} data-testid="run-status">{STATUS_LABEL[run.status as RunStatus]}</Badge>}
        </div>
        <div className="rounded-lg border border-primary/30 p-3 text-sm" data-testid="automation-lock"><p className="font-semibold">Planning only — automatic execution locked</p><p className="text-muted-foreground mt-1">{AUTOMATION_LOCK_REASON}</p></div>

        {!open ? (
          <>
            <p className="text-sm text-muted-foreground">
              {run ? `The last run was ${STATUS_LABEL[run.status as RunStatus].toLowerCase()}. ` : ""}
              Start a planning run to record approval checkpoints. It does not execute jobs, publish, send emails or charge credits.
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              {modePicker(mode, setMode, "run-mode-new")}
              {ceilingField("run-ceiling-new")}
            </div>
            <Button onClick={() => start.mutate()} disabled={busy || !validCeiling(ceilingNumber)}>
              <Play className="h-4 w-4 mr-1" />Start run
            </Button>
          </>
        ) : (
          <>
            <div className="rounded-lg border bg-muted/40 p-4 space-y-3" data-testid="run-next">
              <p className="text-sm font-medium">{describeAction(action!)}</p>
              {action!.kind === "approve" && (
                <>
                  <p className="text-xs text-muted-foreground">{action.step.approval.reason}</p>
                  <Button size="sm" onClick={() => approve.mutate(action.step.id)} disabled={busy}>
                    <ShieldCheck className="h-4 w-4 mr-1" />Approve step {action.step.order}
                  </Button>
                </>
              )}
              {action!.kind === "all_steps_done" && <p className="text-xs text-muted-foreground">Asset verification is required before completion can be recorded.</p>}
            </div>

            <p className="text-sm" data-testid="run-credits">
              {runQuery.data.spent} task credits charged during this run's time window · automatic execution locked
              {runQuery.data.failed > 0 && <span className="text-muted-foreground"> · {runQuery.data.failed} failed generation{runQuery.data.failed === 1 ? "" : "s"}, not charged and not retried automatically</span>}
            </p>

            <div className="grid gap-4 sm:grid-cols-2">
              {modePicker(run.mode as RunMode, (m) => update.mutate({ mode: m }), "run-mode")}
              <div className="space-y-2">
                {ceilingField("run-ceiling")}
                {run.credit_ceiling > 0 && <Button size="sm" variant="outline" disabled={busy} onClick={() => update.mutate({ credit_ceiling: 0 })}>Reset legacy ceiling to 0</Button>}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {run.status === "active" ? (
                <Button variant="outline" size="sm" onClick={() => update.mutate({ status: "paused" })} disabled={busy}><Pause className="h-4 w-4 mr-1" />Pause</Button>
              ) : (
                <Button size="sm" onClick={() => update.mutate({ status: "active" })} disabled={busy}><Play className="h-4 w-4 mr-1" />Resume</Button>
              )}
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="outline" size="sm" disabled={busy}><Square className="h-4 w-4 mr-1" />Cancel run</Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Cancel this run?</AlertDialogTitle>
                    <AlertDialogDescription>
                      A cancelled run cannot be resumed. Your finished work is kept, and you can start a new run at any time.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Keep run</AlertDialogCancel>
                    <AlertDialogAction onClick={() => update.mutate({ status: "cancelled" })}>Cancel run</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </>
        )}

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Run activity</h3>
          {events.isError ? (
            <p className="text-sm text-destructive">Could not load activity.</p>
          ) : !events.data ? (
            <p className="text-sm text-muted-foreground">Loading…</p>
          ) : events.data.length === 0 ? (
            <p className="text-sm text-muted-foreground">No run activity yet.</p>
          ) : (
            <ul className="text-sm space-y-1" data-testid="run-activity">
              {events.data.map((e) => {
                const d = (e.details ?? {}) as Record<string, string | number>;
                const extra = d.step ?? d.mode ?? (d.credit_ceiling !== undefined ? `${d.credit_ceiling} credits` : "");
                return (
                  <li key={e.id} className="flex justify-between gap-3">
                    <span>{EVENT_LABEL[e.action] ?? e.action}{extra !== "" ? `: ${extra}` : ""}</span>
                    <span className="text-muted-foreground shrink-0">{new Date(e.created_at).toLocaleString()}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
