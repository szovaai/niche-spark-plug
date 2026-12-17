import { defineTool } from "@lovable.dev/mcp-js";
import { PLAYBOOKS } from "../../playbooks";
import { fail, logAgentActivity, ok } from "../access";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "list_playbooks",
  title: "List playbooks",
  description: "List the business-building playbooks this platform offers, with their version and step titles. Contains no business data.",
  inputSchema: {},
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (_input, ctx) => {
    if (!ctx.isAuthenticated()) return fail("Not authenticated");
    await logAgentActivity(supabaseForUser(ctx), ctx, "list_playbooks", null, true);
    return ok({
      playbooks: PLAYBOOKS.map((p) => ({
        id: p.id, title: p.title, version: p.version, summary: p.summary,
        steps: p.steps.map((s) => ({ id: s.id, order: s.order, title: s.title, depends_on: s.depends_on })),
      })),
    });
  },
});
