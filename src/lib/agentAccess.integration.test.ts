import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";

// Read-only integration tests against the live access rules.
function query(sql: string) {
  return JSON.parse(execFileSync("lovable", ["supabase", "query", sql, "--json"], { encoding: "utf8" })).rows[0];
}
describe("Live agent access permissions", () => {
  it("keeps agent access rows private and closed to signed-out visitors", () => {
    expect(query(`SELECT c.relrowsecurity AS rls, has_table_privilege('anon','public.agent_business_access','SELECT') AS anon_read FROM pg_class c WHERE c.oid = 'public.agent_business_access'::regclass`)).toEqual({ rls: true, anon_read: false });
  }, 30000);
  it("refuses every change made with a connected agent's token", () => {
    expect(query(`SELECT count(*)::int AS write_policies, count(*) FILTER (WHERE coalesce(qual,'') || coalesce(with_check,'') LIKE '%client_id%')::int AS agent_blocked FROM pg_policies WHERE schemaname='public' AND tablename='agent_business_access' AND cmd IN ('INSERT','UPDATE','DELETE')`)).toEqual({ write_policies: 3, agent_blocked: 3 });
  }, 30000);
});
