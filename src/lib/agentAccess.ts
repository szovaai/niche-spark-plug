// Agent access rules and the agent tool registry (Empire AI 4.0, Phase 1).
// Pure module: shared by the MCP tools (server) and the AI Agents page (browser).

export type AgentAccessLevel = "read" | "draft";

export interface AgentAccessRow {
  project_id: string;
  access_level: string;
  credit_limit: number;
  expires_at: string | null;
}

/** A business is open to agents only while an unexpired access row exists. */
export function isAccessActive(row: Pick<AgentAccessRow, "expires_at"> | null | undefined, now: Date): boolean {
  if (!row) return false;
  if (!row.expires_at) return true;
  const expires = new Date(row.expires_at).getTime();
  return Number.isFinite(expires) && expires > now.getTime();
}

/** Draft-generation tools are switched off platform-wide until their safety tests pass. */
export const DRAFT_TOOLS_ENABLED = false;

/** An agent may spend credits only with draft access, an active grant and a positive limit. */
export function canAgentDraft(row: AgentAccessRow | null | undefined, now: Date, spentCredits: number, cost: number): boolean {
  if (!DRAFT_TOOLS_ENABLED) return false;
  if (!isAccessActive(row, now) || row!.access_level !== "draft") return false;
  if (!(cost > 0) || !(spentCredits >= 0)) return false;
  return spentCredits + cost <= row!.credit_limit;
}

export type AgentToolStatus = "available" | "locked";
export interface AgentToolInfo { name: string; title: string; kind: "read" | "draft"; status: AgentToolStatus; scope: "business" | "account" }

export const AGENT_TOOLS: AgentToolInfo[] = [
  { name: "whoami", title: "Test the connection", kind: "read", status: "available", scope: "account" },
  { name: "list_business_projects", title: "List authorized businesses", kind: "read", status: "available", scope: "business" },
  { name: "get_business_blueprint", title: "Read the Business Blueprint", kind: "read", status: "available", scope: "business" },
  { name: "get_sales_intelligence_profile", title: "Read the Sales Intelligence Profile", kind: "read", status: "available", scope: "business" },
  { name: "get_product_manuscript", title: "Read the product manuscript", kind: "read", status: "available", scope: "business" },
  { name: "list_playbooks", title: "List playbooks", kind: "read", status: "available", scope: "account" },
  { name: "get_active_playbook", title: "Read the active playbook", kind: "read", status: "available", scope: "business" },
  { name: "get_next_task", title: "Get the next task", kind: "read", status: "available", scope: "business" },
  { name: "get_playbook_run", title: "Read the playbook run", kind: "read", status: "available", scope: "business" },
  { name: "list_toolkits", title: "List toolkits (legacy)", kind: "read", status: "available", scope: "account" },
  { name: "get_toolkit", title: "Read a toolkit (legacy)", kind: "read", status: "available", scope: "account" },
  { name: "list_launch_projects", title: "List launch projects (legacy)", kind: "read", status: "available", scope: "account" },
  { name: "generate_product_outline", title: "Generate a product outline", kind: "draft", status: "locked", scope: "business" },
  { name: "generate_product_section", title: "Generate a product section", kind: "draft", status: "locked", scope: "business" },
  { name: "generate_sales_letter", title: "Generate a sales letter", kind: "draft", status: "locked", scope: "business" },
  { name: "generate_email_sequence", title: "Generate an email sequence", kind: "draft", status: "locked", scope: "business" },
  { name: "submit_work_for_approval", title: "Submit work for approval", kind: "draft", status: "locked", scope: "business" },
];

export type AgentCompatibility = "verified" | "unverified" | "unavailable";
export interface AgentClientInfo { id: string; name: string; compatibility: AgentCompatibility; note: string }

// A client is "verified" only after a real connection to this server has been tested.
const UNTESTED = "Not tested with this server yet. It should work if it supports remote MCP servers with OAuth sign-in.";
export const AGENT_CLIENTS: AgentClientInfo[] = [
  { id: "grok", name: "Grok Bot", compatibility: "unverified", note: UNTESTED },
  { id: "chatgpt", name: "ChatGPT", compatibility: "unverified", note: UNTESTED },
  { id: "claude", name: "Claude", compatibility: "unverified", note: UNTESTED },
  { id: "claude-code", name: "Claude Code", compatibility: "unverified", note: UNTESTED },
  { id: "muse", name: "Muse", compatibility: "unverified", note: UNTESTED },
  { id: "openai-dots", name: "OpenAI dots", compatibility: "unverified", note: UNTESTED },
  { id: "openclaw", name: "OpenClaw", compatibility: "unverified", note: UNTESTED },
  { id: "hermes", name: "Hermes Agent", compatibility: "unverified", note: UNTESTED },
  { id: "custom-mcp", name: "Custom MCP client", compatibility: "unverified", note: "Any client that supports remote MCP over HTTP with OAuth 2.1 and dynamic client registration." },
  { id: "custom-rest", name: "Custom REST client", compatibility: "unavailable", note: "No REST API is offered yet. Agents connect through MCP only." },
];

export interface PlaybookMission { id: string; label: string; tasks: { key: string; label: string }[] }
export interface NextTask { mission_id: string; mission_label: string; task_key: string | null; task_label: string | null; all_missions_complete: boolean }

/** The first unfinished task of the current mission, falling back to the first unfinished mission. */
export function pickNextTask(
  missions: PlaybookMission[],
  currentMissionId: string | null | undefined,
  progress: { mission_id: string; status: string }[],
  tasks: { mission_id: string; task_key: string; status: string }[],
): NextTask | null {
  if (missions.length === 0) return null;
  const complete = new Set(progress.filter((p) => p.status === "complete").map((p) => p.mission_id));
  const closed = new Set(tasks.filter((t) => t.status === "done" || t.status === "skipped").map((t) => `${t.mission_id}:${t.task_key}`));
  const current = missions.find((m) => m.id === currentMissionId && !complete.has(m.id));
  const mission = current ?? missions.find((m) => !complete.has(m.id));
  if (!mission) {
    const last = missions[missions.length - 1];
    return { mission_id: last.id, mission_label: last.label, task_key: null, task_label: null, all_missions_complete: true };
  }
  const task = mission.tasks.find((t) => !closed.has(`${mission.id}:${t.key}`));
  return { mission_id: mission.id, mission_label: mission.label, task_key: task?.key ?? null, task_label: task?.label ?? null, all_missions_complete: false };
}
