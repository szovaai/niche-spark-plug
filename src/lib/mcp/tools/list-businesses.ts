import { defineTool } from "@lovable.dev/mcp-js";
import { isAccessActive } from "../../agentAccess";
import { fail, logAgentActivity, ok } from "../access";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "list_business_projects",
  title: "List authorized businesses",
  description: "List the businesses the signed-in owner has opened to AI agents, with each one's access level and expiry.",
  inputSchema: {},
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (_input, ctx) => {
    const userId = ctx.isAuthenticated() ? ctx.getUserId() : undefined;
    if (!userId) return fail("Not authenticated");
    const supabase = supabaseForUser(ctx);
    const { data: grants, error } = await supabase
      .from("agent_business_access")
      .select("project_id, access_level, credit_limit, expires_at")
      .eq("user_id", userId)
      .limit(200);
    if (error) return fail("Could not load agent access. Try again.");
    const now = new Date();
    const active = (grants ?? []).filter((g) => isAccessActive(g, now));
    let businesses: Record<string, unknown>[] = [];
    if (active.length > 0) {
      const { data, error: pErr } = await supabase
        .from("business_projects")
        .select("id, project_name, status, current_stage, current_mission_id, overall_progress_pct, updated_at")
        .eq("user_id", userId)
        .in("id", active.map((g) => g.project_id))
        .order("updated_at", { ascending: false });
      if (pErr) return fail("Could not load businesses. Try again.");
      businesses = (data ?? []).map((p) => {
        const g = active.find((a) => a.project_id === p.id)!;
        return { ...p, agent_access: { level: "read", expires_at: g.expires_at } };
      });
    }
    await logAgentActivity(supabase, ctx, "list_business_projects", null, true);
    return ok({ businesses });
  },
});
