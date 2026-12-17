import { describe, expect, it } from "vitest";
import { AGENT_CLIENTS, AGENT_TOOLS, canAgentDraft, isAccessActive, pickNextTask } from "./agentAccess";

const now = new Date("2026-12-17T00:00:00Z");
const row = (over = {}) => ({ project_id: "p", access_level: "read", credit_limit: 0, expires_at: null as string | null, ...over });

describe("agent access to a business", () => {
  it("is closed when the owner has not opened the business", () => {
    expect(isAccessActive(null, now)).toBe(false);
    expect(isAccessActive(undefined, now)).toBe(false);
  });
  it("is open without an expiry and until the expiry passes", () => {
    expect(isAccessActive(row(), now)).toBe(true);
    expect(isAccessActive(row({ expires_at: "2026-12-18T00:00:00Z" }), now)).toBe(true);
  });
  it("closes at and after the expiry, and on an unreadable expiry", () => {
    expect(isAccessActive(row({ expires_at: "2026-12-17T00:00:00Z" }), now)).toBe(false);
    expect(isAccessActive(row({ expires_at: "2026-12-01T00:00:00Z" }), now)).toBe(false);
    expect(isAccessActive(row({ expires_at: "not-a-date" }), now)).toBe(false);
  });
});

describe("agent credit spending", () => {
  it("is refused for every grant while draft tools are switched off", () => {
    expect(canAgentDraft(row({ access_level: "draft", credit_limit: 100 }), now, 0, 1)).toBe(false);
    expect(canAgentDraft(row(), now, 0, 1)).toBe(false);
    expect(canAgentDraft(null, now, 0, 1)).toBe(false);
  });
});

describe("agent tool registry", () => {
  it("offers only read tools; every draft tool is locked", () => {
    for (const t of AGENT_TOOLS) expect(t.status).toBe(t.kind === "read" ? "available" : "locked");
  });
  it("shows no agent as verified before a real connection test", () => {
    expect(AGENT_CLIENTS.filter((c) => c.compatibility === "verified")).toEqual([]);
  });
});

describe("next task", () => {
  const missions = [
    { id: "m0", label: "Discovery", tasks: [{ key: "a", label: "A" }, { key: "b", label: "B" }] },
    { id: "m1", label: "Opportunity", tasks: [{ key: "c", label: "C" }] },
  ];
  it("returns the first open task of the current mission", () => {
    expect(pickNextTask(missions, "m0", [], [{ mission_id: "m0", task_key: "a", status: "done" }]))
      .toEqual({ mission_id: "m0", mission_label: "Discovery", task_key: "b", task_label: "B", all_missions_complete: false });
  });
  it("skips a completed current mission", () => {
    expect(pickNextTask(missions, "m0", [{ mission_id: "m0", status: "complete" }], [])?.task_key).toBe("c");
  });
  it("starts at the first mission when none is set", () => {
    expect(pickNextTask(missions, null, [], [])?.task_key).toBe("a");
  });
  it("reports when every mission is complete", () => {
    const done = missions.map((m) => ({ mission_id: m.id, status: "complete" }));
    expect(pickNextTask(missions, "m1", done, [])).toMatchObject({ task_key: null, all_missions_complete: true });
  });
});
