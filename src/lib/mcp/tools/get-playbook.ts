import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { MISSIONS } from "../../missions";
import { fail, ok, withBusiness } from "../access";

export default defineTool({
  name: "get_active_playbook",
  title: "Get active playbook",
  description: "Read the business's active playbook: the ordered missions and tasks with their current status and progress.",
  inputSchema: { project_id: z.string().uuid().describe("Business id from list_business_projects.") },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: ({ project_id }, ctx) =>
    withBusiness(ctx, project_id, "get_active_playbook", async ({ supabase, project }) => {
      const [progress, tasks] = await Promise.all([
        supabase.from("mission_progress").select("mission_id, status, progress_pct").eq("project_id", project_id),
        supabase.from("mission_tasks").select("mission_id, task_key, status").eq("project_id", project_id),
      ]);
      if (progress.error || tasks.error) return fail("Could not load the playbook. Try again.");
      const steps = MISSIONS.map((m) => {
        const p = (progress.data ?? []).find((r) => r.mission_id === m.id);
        return {
          id: m.id,
          phase: m.phase,
          label: m.label,
          goal: m.headline,
          weight: m.weight,
          status: p?.status ?? "locked",
          progress_pct: p?.progress_pct ?? 0,
          tasks: m.tasks.map((t) => ({
            key: t.key,
            label: t.label,
            status: (tasks.data ?? []).find((r) => r.mission_id === m.id && r.task_key === t.key)?.status ?? "pending",
          })),
        };
      });
      return ok({
        business: { id: project.id, name: project.project_name },
        playbook: { id: "digital-product-missions", version: "2", current_mission_id: project.current_mission_id ?? null, overall_progress_pct: project.overall_progress_pct ?? 0, steps },
      });
    }),
});
