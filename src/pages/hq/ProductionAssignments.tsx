import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { formatDistanceToNow } from "date-fns";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import type { Tables } from "@/integrations/supabase/types";

type Job = Tables<"execution_jobs">;
type Action = "approve" | "reject" | "request_changes" | "pause" | "cancel" | "resume" | "refresh";
const labels: Record<string, string> = {
  awaiting_approval: "Awaiting approval", approved: "Ready", queued: "Ready", processing: "In progress",
  awaiting_review: "Quality review", revision_required: "Changes required", completed: "Completed",
  paused: "Paused", cancelled: "Cancelled", failed: "Failed", execution_locked: "Execution locked",
  reconciliation_required: "Reconciliation required", draft: "Planned",
};
type Report = { checks: { key: string; label: string; present: boolean }[]; missing_information: string[];
  next_steps: { step_id: string; action: string }[]; limitations: string; business_name: string };

export function ProductionAssignments({ projectId, projectName }: { projectId: string; projectName: string }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [params, setParams] = useSearchParams();
  const filter = params.get("assignment_status") ?? "all";
  const page = Math.max(0, Number.parseInt(params.get("assignment_page") ?? "0") || 0);
  const selected = params.get("assignment");
  const key = ["execution-jobs", user?.id, projectId];
  const select = (id: string) => setParams((p) => { p.set("assignment", id); return p; });
  const jobs = useQuery({
    queryKey: [...key, filter, page], enabled: !!user,
    queryFn: async () => {
      const rows: Job[] = [];
      let count = 0;
      while (rows.length < 12) {
        let query = supabase.from("execution_jobs").select("*", { count: "exact" })
          .eq("project_id", projectId).eq("user_id", user!.id);
        if (filter !== "all") query = query.eq("status", filter);
        const result = await query.order("created_at", { ascending: false }).order("id")
          .range(page * 12 + rows.length, page * 12 + 11);
        if (result.error) throw result.error;
        count = result.count ?? 0;
        if (!result.data.length) break;
        rows.push(...result.data);
      }
      return { rows, count };
    },
  });
  const detail = useQuery({ queryKey: [...key, "detail", selected], enabled: !!user && !!selected,
    queryFn: async () => {
      const result = await supabase.from("execution_jobs").select("*").eq("id", selected!)
        .eq("project_id", projectId).eq("user_id", user!.id).maybeSingle();
      if (result.error) throw result.error;
      return result.data;
    },
  });
  const history = useQuery({ queryKey: [...key, "history", selected, detail.data?.updated_at], enabled: !!detail.data,
    queryFn: async () => {
      const result = await supabase.from("execution_events").select("id,action,created_at,details")
        .eq("job_id", selected!).eq("project_id", projectId).order("id", { ascending: false }).limit(50);
      if (result.error) throw result.error;
      return result.data;
    },
  });
  const create = useMutation({ mutationFn: async () => {
    const result = await supabase.rpc("request_readiness_assignment", {
      _project_id: projectId, _idempotency_key: crypto.randomUUID(),
    });
    if (result.error) throw result.error;
    return result.data;
  }, onSuccess: (id) => { select(id); qc.invalidateQueries({ queryKey: key }); },
    onError: () => toast.error("Could not prepare the assignment. Try again."),
  });
  const decide = useMutation({ mutationFn: async (action: Action) => {
    if (!detail.data) throw new Error("Assignment unavailable");
    const result = await supabase.rpc("decide_readiness_assignment", {
      _job_id: detail.data.id, _input_version: detail.data.input_version, _action: action,
    });
    if (result.error) throw result.error;
    return result.data as { status: string; reason?: string };
  }, onSuccess: (result) => {
    qc.invalidateQueries({ queryKey: key });
    qc.invalidateQueries({ queryKey: ["financial-summary"] });
    if (result.reason) toast.info(result.reason);
    else if (result.status === "completed") toast.success("Readiness report verified and saved.");
  }, onError: () => { qc.invalidateQueries({ queryKey: key }); toast.error("That action could not be saved. Reload the assignment and try again."); },
  });
  const costPreview = useQuery({ queryKey: ["assignment-cost", user?.id, selected, detail.data?.updated_at], enabled: !!detail.data, queryFn: async () => { const r = await supabase.rpc("assignment_cost_preview", { _job_id: selected! }); if (r.error) throw r.error; return r.data as { maximum: number; available: number; remaining: number; execution: string }; } });
  const job = detail.data;
  const report = job?.output_json as unknown as Report | null;
  const terminal = job && ["completed", "cancelled"].includes(job.status);
  return <Card id="production" data-testid="production-assignments">
    <CardHeader className="gap-3">
      <CardTitle className="text-lg">Production assignments</CardTitle>
      <p className="text-sm text-muted-foreground">Review what is missing before creating your first product. This assignment checks saved business decisions, costs 0 credits and makes no external changes.</p>
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
        <Button className="min-h-11 whitespace-normal" disabled={create.isPending} onClick={() => create.mutate()}>{create.isPending ? "Preparing…" : "Create readiness assignment"}</Button>
        <Select value={filter} onValueChange={(v) => setParams((p) => { p.set("assignment_status", v); p.delete("assignment_page"); return p; })}>
          <SelectTrigger aria-label="Assignment status" className="sm:w-52 min-h-11"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">All assignments</SelectItem>{Object.entries(labels).map(([id, label]) => <SelectItem key={id} value={id}>{label}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      <p className="text-xs text-muted-foreground">Paid AI, external actions and Autopilot remain locked. This small internal report runs when you approve it; longer background assignments are not enabled.</p>
    </CardHeader>
    <CardContent className="space-y-4 min-w-0">
      {jobs.isPending && <p className="text-sm">Loading assignments…</p>}
      {jobs.isError && <div><p>Could not load assignments.</p><Button variant="outline" onClick={() => jobs.refetch()}>Retry assignments</Button></div>}
      {jobs.data?.count === 0 && <p className="text-sm text-muted-foreground">No assignments match this view. Prepare a readiness review to get started.</p>}
      <div className="grid md:grid-cols-2 gap-3">
        {jobs.data?.rows.map((j) => <button key={j.id} onClick={() => select(j.id)} className={`text-left rounded-xl border p-4 space-y-2 min-w-0 ${selected === j.id ? "border-primary bg-primary/5" : "border-border"}`} aria-label={`Open assignment ${j.id}`}>
          <div className="flex flex-wrap gap-2 items-center"><span className="font-medium">{j.title}</span><Badge variant="secondary">{labels[j.status]}</Badge></div>
          <p className="text-sm text-muted-foreground">{projectName} · {j.department} · {j.assigned_role}</p>
          <p className="text-xs">Saved report + missing decisions + next steps · Estimate {j.estimated_credits} credits · Used {j.actual_credits}</p>
          <p className="text-xs text-muted-foreground">Updated {formatDistanceToNow(new Date(j.updated_at), { addSuffix: true })}</p>
        </button>)}
      </div>
      {(page > 0 || (jobs.data?.count ?? 0) > 12) && <div className="flex gap-3 items-center">
        <Button variant="outline" disabled={page === 0} onClick={() => setParams((p) => { p.set("assignment_page", String(page - 1)); return p; })}>Previous assignments</Button>
        <Button variant="outline" disabled={!jobs.data || (page + 1) * 12 >= jobs.data.count} onClick={() => setParams((p) => { p.set("assignment_page", String(page + 1)); return p; })}>Next assignments</Button>
      </div>}
      {selected && detail.isPending && <p>Loading assignment…</p>}
      {selected && (detail.isError || detail.data === null) && <p className="text-sm text-destructive">This assignment is not available for the selected business.</p>}
      {job && <section className="rounded-xl border border-primary/30 p-4 space-y-4 break-words" data-testid="assignment-detail">
        <div className="space-y-1"><h3 className="font-semibold">{job.title}</h3><Badge>{labels[job.status]}</Badge><p className="text-xs text-muted-foreground">Assignment {job.id} · Version {job.playbook_version}</p></div>
        <p className="text-sm">Atlas recommends this review to identify missing business decisions before product planning. {projectName} · Strategy · Product Strategist.</p>
        <div className="rounded-lg bg-muted/40 p-3 text-sm space-y-1">
          <p>Expected: saved readiness report, missing information and next steps.</p>
          <p>Estimated / reserved / used: {job.estimated_credits} / {job.reserved_credits} / {job.actual_credits} credits.</p>
          {costPreview.data && <><p>Maximum authorized: {costPreview.data.maximum} credits · Available account balance: {costPreview.data.available} · Expected remaining: {costPreview.data.remaining}.</p><p>Execution: {costPreview.data.execution}. Automatic spending limit: 0 credits; paid execution locked.</p></>}
          {costPreview.isError && <p>Cost preview unavailable. Reload before approving.</p>}
          <p>Provider cost: no AI provider is called. Required permission: business owner. External consequences: none.</p>
          <p>Sources: the selected business and its latest saved blueprint. No dependent assignments.</p>
        </div>
        {job.error_info && <p className="text-sm text-destructive">{String((job.error_info as { reason?: string }).reason ?? "This assignment needs attention.")}</p>}
        {!terminal && <div className="flex flex-wrap gap-2">
          {job.status === "awaiting_approval" && <>
            <Button className="min-h-11" disabled={decide.isPending || !costPreview.data} onClick={() => decide.mutate("approve")}>Approve and run · 0 credits</Button>
            <Button className="min-h-11" variant="outline" disabled={decide.isPending} onClick={() => decide.mutate("reject")}>Reject assignment</Button>
            <Button className="min-h-11" variant="outline" disabled={decide.isPending} onClick={() => decide.mutate("request_changes")}>Request changes</Button>
          </>}
          {["awaiting_approval", "revision_required"].includes(job.status) && <Button className="min-h-11" variant="outline" disabled={decide.isPending} onClick={() => decide.mutate("pause")}>Pause assignment</Button>}
          {job.status === "paused" && <Button className="min-h-11" disabled={decide.isPending} onClick={() => decide.mutate("resume")}>Resume for approval</Button>}
          {job.status === "revision_required" && <Button className="min-h-11" disabled={decide.isPending} onClick={() => decide.mutate("refresh")}>Refresh proposal</Button>}
          <Button className="min-h-11" variant="outline" disabled={decide.isPending} onClick={() => decide.mutate("cancel")}>Cancel assignment</Button>
        </div>}
        {job.status === "awaiting_approval" && <p className="text-xs text-muted-foreground">Approval applies only to this saved version. Changed business information requires a new approval.</p>}
        {report && job.quality_status === "verified" && <div className="space-y-3" data-testid="readiness-report">
          <h4 className="font-semibold">Verified saved readiness report</h4>
          <p className="text-sm">{report.missing_information.length ? `${report.missing_information.length} decisions need attention.` : "All eight planning decisions are recorded."}</p>
          <ul className="grid sm:grid-cols-2 gap-2 text-sm">{report.checks.map((c) => <li key={c.key} className="rounded-md border p-2">{c.label}: <span className={c.present ? "text-primary" : "text-muted-foreground"}>{c.present ? "Recorded" : "Missing"}</span></li>)}</ul>
          <h5 className="font-medium text-sm">Recommended next steps</h5>
          {report.next_steps.length ? <ul className="list-disc pl-5 text-sm space-y-1">{report.next_steps.map((s) => <li key={s.action}>{s.action}</li>)}</ul> : <p className="text-sm">Review your product plan with the existing playbook.</p>}
          <p className="text-xs text-muted-foreground">{report.limitations}</p>
          <Button variant="outline" asChild><Link to={`/playbook?business=${projectId}`}>Open business playbook</Link></Button>
        </div>}
        <details className="text-sm"><summary className="cursor-pointer min-h-11 py-3 font-medium">Saved source information</summary><pre className="whitespace-pre-wrap break-all rounded-md bg-muted/40 p-3 text-xs">{JSON.stringify(job.input_json, null, 2)}</pre></details>
        <div className="space-y-2"><h4 className="font-medium text-sm">Assignment and approval history · latest 50 events</h4>
          {history.isError && <p>Could not load history.</p>}
          {history.data?.map((e) => <div key={e.id} className="text-xs flex flex-wrap justify-between gap-2 border-b pb-2"><span>{e.action.replace(/_/g, " ")} · owner-authorized internal workflow</span><span className="text-muted-foreground">{new Date(e.created_at).toLocaleString()}</span></div>)}
        </div>
      </section>}
    </CardContent>
  </Card>;
}