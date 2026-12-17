import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { DIGITAL_PRODUCT_PLAYBOOK, describeStep, nextStep, playbookProgress, resolvePlaybook, type PlaybookSignal } from "../../playbooks";
import { fail, ok, withBusiness, type BusinessScope } from "../access";

/** Loads the saved records that decide each playbook step's status. */
export async function loadPlaybookState({ supabase }: BusinessScope, projectId: string) {
  const [progress, tasks, blueprint] = await Promise.all([
    supabase.from("mission_progress").select("mission_id, status").eq("project_id", projectId),
    supabase.from("mission_tasks").select("mission_id, task_key, status").eq("project_id", projectId),
    supabase.from("business_blueprints").select("target_audience").eq("project_id", projectId).maybeSingle(),
  ]);
  if (progress.error || tasks.error || blueprint.error) return null;
  const signals: PlaybookSignal[] = [];
  if (blueprint.data) signals.push("blueprint_saved");
  if (blueprint.data?.target_audience?.trim()) signals.push("audience_defined");
  return resolvePlaybook(DIGITAL_PRODUCT_PLAYBOOK, { missions: progress.data ?? [], tasks: tasks.data ?? [], signals });
}

export default defineTool({
  name: "get_active_playbook",
  title: "Get active playbook",
  description: "Read the business's active playbook: every ordered step with its required inputs, tools, expected outputs, completion criteria, dependencies, approval rule, budget limit, error recovery and current status. Fetch it before acting instead of relying on a remembered copy.",
  inputSchema: { project_id: z.string().uuid().describe("Business id from list_business_projects.") },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: ({ project_id }, ctx) =>
    withBusiness(ctx, project_id, "get_active_playbook", async (scope) => {
      const state = await loadPlaybookState(scope, project_id);
      if (!state) return fail("Could not load the playbook. Try again.");
      const pb = DIGITAL_PRODUCT_PLAYBOOK;
      return ok({
        business: { id: scope.project.id, name: scope.project.project_name },
        playbook: {
          id: pb.id, title: pb.title, version: pb.version, summary: pb.summary,
          progress: playbookProgress(pb, state),
          next_step_id: nextStep(pb, state)?.id ?? null,
          steps: pb.steps.map((s) => describeStep(s, state[s.id])),
        },
      });
    }),
});
