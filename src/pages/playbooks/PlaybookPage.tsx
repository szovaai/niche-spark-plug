import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Circle, Lock, ShieldCheck } from "lucide-react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { AGENT_TOOLS } from "@/lib/agentAccess";
import {
  DIGITAL_PRODUCT_PLAYBOOK as PB, nextStep, playbookProgress, resolvePlaybook,
  type ApprovalLevel, type PlaybookSignal, type StepState,
} from "@/lib/playbooks";
import RunPanel from "./RunPanel";

const APPROVAL: Record<ApprovalLevel, string> = {
  none: "No approval needed",
  owner_review: "You review the result",
  owner_required: "Needs your approval",
};
const toolTitle = (name: string) => AGENT_TOOLS.find((t) => t.name === name);

const Detail = ({ title, items }: { title: string; items: string[] }) => (
  <div>
    <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">{title}</h4>
    <ul className="list-disc pl-5 text-sm space-y-0.5">{items.map((i) => <li key={i}>{i}</li>)}</ul>
  </div>
);

function StatusIcon({ state }: { state?: StepState }) {
  if (state?.status === "complete") return <CheckCircle2 className="h-5 w-5 text-primary shrink-0" aria-label="Complete" />;
  if (state?.status === "blocked") return <Lock className="h-5 w-5 text-muted-foreground/60 shrink-0" aria-label="Waiting on earlier steps" />;
  return <Circle className="h-5 w-5 text-foreground shrink-0" aria-label={state ? "Ready" : "Not started"} />;
}

export default function PlaybookPage() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();

  const businesses = useQuery({
    queryKey: ["playbook-businesses", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("business_projects").select("id, project_name")
        .eq("user_id", user!.id).order("updated_at", { ascending: false }).limit(100);
      if (error) throw error;
      return data;
    },
  });
  const projectId = params.get("business") ?? businesses.data?.[0]?.id ?? null;

  const facts = useQuery({
    queryKey: ["playbook-state", projectId],
    enabled: !!projectId,
    queryFn: async () => {
      const [missions, tasks, blueprint] = await Promise.all([
        supabase.from("mission_progress").select("mission_id, status").eq("project_id", projectId!),
        supabase.from("mission_tasks").select("mission_id, task_key, status").eq("project_id", projectId!),
        supabase.from("business_blueprints").select("target_audience").eq("project_id", projectId!).maybeSingle(),
      ]);
      if (missions.error || tasks.error || blueprint.error) throw missions.error ?? tasks.error ?? blueprint.error;
      const signals: PlaybookSignal[] = [];
      if (blueprint.data) signals.push("blueprint_saved");
      if (blueprint.data?.target_audience?.trim()) signals.push("audience_defined");
      return { missions: missions.data, tasks: tasks.data, signals };
    },
  });

  const state = facts.data ? resolvePlaybook(PB, facts.data) : null;
  const progress = state ? playbookProgress(PB, state) : null;
  const next = state ? nextStep(PB, state) : null;
  const titleOf = (id: string) => PB.steps.find((s) => s.id === id)?.title ?? id;

  return (
    <DashboardLayout title="Playbook">
      <div className="max-w-4xl mx-auto p-4 md:p-6 space-y-6">
        <header>
          <p className="text-xs uppercase tracking-[0.2em] text-primary font-semibold">Manage</p>
          <h1 className="text-3xl font-bold mt-1">{PB.title}</h1>
          <p className="text-muted-foreground mt-2">
            {PB.summary} You, Atlas and any AI agent you connect all follow this same plan.
          </p>
          <p className="text-xs text-muted-foreground mt-2">Version {PB.version}</p>
        </header>

        <Card>
          <CardContent className="p-5 space-y-4">
            {businesses.isError ? (
              <p className="text-sm text-destructive">Could not load your businesses. Refresh to try again.</p>
            ) : !businesses.data ? (
              <p className="text-sm text-muted-foreground">Loading your businesses…</p>
            ) : businesses.data.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                You have no business yet. <Link to="/hq" className="text-primary underline">Start one in Business HQ</Link> to track it against this playbook.
              </p>
            ) : (
              <>
                <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                  <label htmlFor="playbook-business" className="text-sm font-medium shrink-0">Business</label>
                  <Select value={projectId ?? undefined} onValueChange={(v) => setParams((p) => { p.set("business", v); return p; })}>
                    <SelectTrigger id="playbook-business" className="sm:max-w-sm"><SelectValue placeholder="Choose a business" /></SelectTrigger>
                    <SelectContent>
                      {businesses.data.map((b) => <SelectItem key={b.id} value={b.id}>{b.project_name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                {facts.isError ? (
                  <p className="text-sm text-destructive">Could not load this business's progress. Refresh to try again.</p>
                ) : !progress ? (
                  <p className="text-sm text-muted-foreground">Loading progress…</p>
                ) : (
                  <div className="space-y-2" data-testid="playbook-progress">
                    <div className="flex justify-between text-sm">
                      <span>{progress.complete} of {progress.tracked} tracked steps complete</span>
                      <span className="text-muted-foreground">{PB.steps.length - progress.tracked} confirmed by hand</span>
                    </div>
                    <Progress value={(progress.complete / progress.tracked) * 100} />
                    <p className="text-sm">
                      <span className="text-muted-foreground">Next step: </span>
                      <span className="font-medium">{next ? `${next.order}. ${next.title}` : "Every step is complete."}</span>
                    </p>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>

        {projectId && state && <RunPanel key={projectId} projectId={projectId} state={state} />}

        <Accordion type="multiple" className="space-y-2">
          {PB.steps.map((s) => {
            const st = state?.[s.id];
            return (
              <AccordionItem key={s.id} value={s.id} className="rounded-lg border bg-card px-4" data-testid={`step-${s.id}`}>
                <AccordionTrigger className="hover:no-underline gap-3 text-left">
                  <span className="flex items-center gap-3 flex-1 min-w-0">
                    <StatusIcon state={st} />
                    <span className="min-w-0">
                      <span className="block font-medium">{s.order}. {s.title}</span>
                      <span className="block text-xs text-muted-foreground font-normal">
                        {st?.status === "complete" ? "Complete"
                          : st?.status === "blocked" ? `Waiting on: ${st.waiting_on.map(titleOf).join(", ")}`
                          : st && !st.tracked ? "Confirmed by hand — not tracked automatically yet"
                          : st ? "Ready to work on" : s.goal}
                      </span>
                    </span>
                  </span>
                  {s.approval.level === "owner_required" && (
                    <Badge variant="outline" className="shrink-0 hidden sm:inline-flex"><ShieldCheck className="h-3 w-3 mr-1" />Your approval</Badge>
                  )}
                </AccordionTrigger>
                <AccordionContent className="space-y-4 pt-1">
                  <p className="text-sm">{s.goal}</p>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Detail title="Needs" items={s.required_inputs} />
                    <Detail title="Produces" items={s.expected_outputs} />
                    <Detail title="Done when" items={s.completion_criteria} />
                    <Detail title="If something goes wrong" items={s.error_recovery} />
                    <Detail title="Approval" items={[`${APPROVAL[s.approval.level]}. ${s.approval.reason}`]} />
                    <Detail title="Budget" items={[s.budget.note]} />
                  </div>
                  {s.tools.app.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {s.tools.app.map((t) => (
                        <Link key={t.path} to={t.path} className="text-sm text-primary underline">Open {t.label}</Link>
                      ))}
                    </div>
                  )}
                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Agent tools for this step</h4>
                    <div className="flex flex-wrap gap-1.5">
                      {s.tools.agent.map((name) => {
                        const t = toolTitle(name);
                        return (
                          <Badge key={name} variant={t?.status === "available" ? "secondary" : "outline"} className="font-normal">
                            {t?.status !== "available" && <Lock className="h-3 w-3 mr-1" />}
                            {t?.title ?? name}{t?.status !== "available" ? " (locked)" : ""}
                          </Badge>
                        );
                      })}
                    </div>
                  </div>
                </AccordionContent>
              </AccordionItem>
            );
          })}
        </Accordion>
      </div>
    </DashboardLayout>
  );
}
