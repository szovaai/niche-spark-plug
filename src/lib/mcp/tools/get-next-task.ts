import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { pickNextTask } from "../../agentAccess";
import { MISSIONS } from "../../missions";
import { fail, ok, withBusiness } from "../access";

export default defineTool({
  name: "get_next_task",
  title: "Get next task",
  description: "Return the next unfinished task in the business's playbook. Read-only: agents cannot complete tasks yet, so report the task to the owner.",
  inputSchema: { project_id: z.string().uuid().describe("Business id from list_business_projects.") },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: ({ project_id }, ctx) =>
    withBusiness(ctx, project_id, "get_next_task", async ({ supabase, project }) => {
      const [progress, tasks] = await Promise.all([
        supabase.from("mission_progress").select("mission_id, status").eq("project_id", project_id),
        supabase.from("mission_tasks").select("mission_id, task_key, status").eq("project_id", project_id),
      ]);
      if (progress.error || tasks.error) return fail("Could not load tasks. Try again.");
      const next = pickNextTask(MISSIONS, project.current_mission_id, progress.data ?? [], tasks.data ?? []);
      return ok({
        business: { id: project.id, name: project.project_name },
        next_task: next,
        owner_next_action: project.next_action ?? null,
        agent_can_execute: false,
      });
    }),
});
