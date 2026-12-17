import type { ToolContext } from "@lovable.dev/mcp-js";
import { isAccessActive, type AgentAccessRow } from "../agentAccess";
import { supabaseForUser } from "./supabase";

type Client = ReturnType<typeof supabaseForUser>;

export const fail = (text: string) => ({ content: [{ type: "text" as const, text }], isError: true });
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const ok = (payload: Record<string, any>) => ({
  content: [{ type: "text" as const, text: JSON.stringify(payload, null, 2) }],
  structuredContent: payload,
});

// One message for "closed", "expired", "not yours" and "does not exist", so nothing leaks.
export const NO_ACCESS =
  "This business is not open to AI agents. Its owner can turn on agent access in PDF Empire AI under AI Agents.";

/** Best-effort activity record shown to the owner on the AI Agents page. */
export async function logAgentActivity(supabase: Client, ctx: ToolContext, tool: string, projectId: string | null, success: boolean) {
  try {
    await supabase.from("audit_logs").insert({
      user_id: ctx.getUserId(),
      project_id: projectId,
      action: "agent.tool_call",
      entity_type: "mcp_tool",
      details: { tool, client_id: ctx.getClientId() ?? null, ok: success },
    });
  } catch {
    // Logging must never break a tool call.
  }
}

export interface BusinessScope {
  supabase: Client;
  userId: string;
  access: AgentAccessRow;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  project: Record<string, any>;
}

/** Runs a tool only for a business the caller owns AND has opened to agents. */
export async function withBusiness(
  ctx: ToolContext,
  projectId: string,
  tool: string,
  run: (scope: BusinessScope) => Promise<ReturnType<typeof ok> | ReturnType<typeof fail>>,
) {
  const userId = ctx.isAuthenticated() ? ctx.getUserId() : undefined;
  if (!userId) return fail("Not authenticated");
  const supabase = supabaseForUser(ctx);

  const { data: access, error } = await supabase
    .from("agent_business_access")
    .select("project_id, access_level, credit_limit, expires_at")
    .eq("project_id", projectId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) return fail("Could not check agent access. Try again.");

  const { data: project } = isAccessActive(access, new Date())
    ? await supabase
        .from("business_projects")
        .select("id, project_name, status, current_stage, current_mission_id, overall_progress_pct, readiness_pct, next_action, updated_at")
        .eq("id", projectId)
        .eq("user_id", userId) // owners only: shared reviewers cannot delegate to an agent
        .maybeSingle()
    : { data: null };

  if (!project) {
    await logAgentActivity(supabase, ctx, tool, null, false);
    return fail(NO_ACCESS);
  }
  const result = await run({ supabase, userId, access: access as AgentAccessRow, project });
  await logAgentActivity(supabase, ctx, tool, projectId, !("isError" in result));
  return result;
}
