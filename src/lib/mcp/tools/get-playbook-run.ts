import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { planRun, runSpend, type PlaybookRun } from "../../execution";
import { DIGITAL_PRODUCT_PLAYBOOK, describeStep } from "../../playbooks";
import { fail, ok, withBusiness } from "../access";
import { loadPlaybookState } from "./get-playbook";

export default defineTool({
  name: "get_playbook_run",
  title: "Get playbook run",
  description: "Read the business's current playbook run: its mode, whether it is active, paused or cancelled, its credit ceiling and spend, and the one thing it is waiting on. Runs are planning records only: automatic execution and automatic spending are locked, and an approval does not start any work. Stop and tell the owner when the run is paused, needs an approval, is locked or uses an older playbook version. Agents cannot start, change or approve a run.",
  inputSchema: { project_id: z.string().uuid().describe("Business id from list_business_projects.") },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: ({ project_id }, ctx) =>
    withBusiness(ctx, project_id, "get_playbook_run", async (scope) => {
      const { supabase, project } = scope;
      const business = { id: project.id, name: project.project_name };
      const { data: run, error } = await supabase
        .from("playbook_runs")
        .select("id, mode, status, credit_ceiling, playbook_id, playbook_version, created_at, ended_at")
        .eq("project_id", project_id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) return fail("Could not load the run. Try again.");
      if (!run) return ok({ business, run: null, note: "The owner has not started a run for this business." });

      let taskQuery = supabase.from("nova_tasks").select("status, credit_cost").eq("project_id", project_id).gte("created_at", run.created_at);
      if (run.ended_at) taskQuery = taskQuery.lte("created_at", run.ended_at);
      const [approvals, tasks, state] = await Promise.all([
        supabase.from("playbook_run_approvals").select("step_id").eq("run_id", run.id),
        taskQuery.limit(1000),
        loadPlaybookState(scope, project_id),
      ]);
      if (approvals.error || tasks.error || !state) return fail("Could not load the run. Try again.");
      if (tasks.data.length >= 1000) return fail("Task history exceeds the planning summary limit; no spending decision can be made.");
      const { spent, failed } = runSpend(tasks.data ?? []);
      const action = planRun(DIGITAL_PRODUCT_PLAYBOOK, run as PlaybookRun, state, (approvals.data ?? []).map((a) => a.step_id), spent);
      return ok({
        business,
        run: {
          id: run.id, mode: run.mode, status: run.status, started_at: run.created_at,
          playbook: { id: run.playbook_id, version: run.playbook_version },
          credits: { ceiling: run.credit_ceiling, spent, remaining: Math.max(0, run.credit_ceiling - spent), failed_generations: failed },
          spend_scope: "Task charges during this run's time window, not an enforced per-run budget",
        },
        waiting_on: {
          kind: action.kind,
          step: "step" in action ? describeStep(action.step, state[action.step.id]) : null,
        },
        agent_can_execute: false,
        automatic_execution: "locked",
      });
    }),
});
