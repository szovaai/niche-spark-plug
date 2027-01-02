import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { DIGITAL_PRODUCT_PLAYBOOK } from "./playbooks";

function query(sql: string) {
  return JSON.parse(execFileSync("lovable", ["supabase", "query", sql, "--json"], { encoding: "utf8" })).rows[0];
}
describe("Live planning run safeguards", () => {
  it("keeps run and approval writes first-party owner only", () => {
    expect(query(`SELECT count(*)::int AS writes, count(*) FILTER (WHERE coalesce(qual,'') || coalesce(with_check,'') LIKE '%client_id%')::int AS blocked FROM pg_policies WHERE schemaname='public' AND tablename IN ('playbook_runs','playbook_run_approvals') AND cmd IN ('INSERT','UPDATE')`)).toEqual({ writes: 3, blocked: 3 });
  });
  it("the database guard covers every current step and no invented steps", () => {
    const { definition } = query(`SELECT pg_get_functiondef('public.playbook_approval_guard()'::regprocedure) AS definition`);
    const array = definition.match(/ARRAY\[([^\]]+)\]/)[1];
    const ids = [...array.matchAll(/'([^']+)'/g)].map((m) => m[1]);
    expect(ids.sort()).toEqual(DIGITAL_PRODUCT_PLAYBOOK.steps.map((s) => s.id).sort());
  });
  it("both inserts and updates use the spending and completion guard", () => {
    expect(query(`SELECT count(*)::int AS guards FROM pg_trigger WHERE tgrelid='public.playbook_runs'::regclass AND tgfoid='public.playbook_runs_guard()'::regprocedure AND NOT tgisinternal`)).toEqual({ guards: 2 });
    const { definition } = query(`SELECT pg_get_functiondef('public.playbook_runs_guard()'::regprocedure) AS definition`);
    expect(definition).toContain("NEW.credit_ceiling <> 0");
    expect(definition).toContain("NEW.status = 'completed'");
  });
});