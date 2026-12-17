import { defineTool } from "@lovable.dev/mcp-js";
import { fail, logAgentActivity, ok } from "../access";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "whoami",
  title: "Who am I",
  description: "Connection test: return the signed-in user's id and email from the verified OAuth token and record the test in the owner's agent activity.",
  inputSchema: {},
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (_input, ctx) => {
    if (!ctx.isAuthenticated()) return fail("Not authenticated");
    await logAgentActivity(supabaseForUser(ctx), ctx, "whoami", null, true);
    return ok({ userId: ctx.getUserId() ?? null, email: ctx.getUserEmail?.() ?? null, connected: true });
  },
});
