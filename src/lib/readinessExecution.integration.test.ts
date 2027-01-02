import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";

// Read-only checks inspect deployed boundaries. Real actions and report values are
// exercised by scripts/check-readiness.py through an isolated signed-in business.
function rows(sql: string) {
  return JSON.parse(execFileSync("lovable", ["supabase", "query", sql, "--json"], { encoding: "utf8" })).rows;
}
describe("Phase 2.1 zero-cost execution boundary", () => {
  it("keeps mutation and event writes out of the browser", () => {
    expect(rows(`SELECT has_table_privilege('authenticated','public.execution_jobs','INSERT') AS insert,
      has_table_privilege('authenticated','public.execution_jobs','UPDATE') AS update,
      has_table_privilege('authenticated','public.execution_jobs','DELETE') AS delete,
      has_table_privilege('authenticated','public.execution_events','UPDATE') AS edit_history,
      has_table_privilege('authenticated','public.execution_events','INSERT') AS fake_history,
      has_function_privilege('anon','public.request_readiness_assignment(uuid,uuid,uuid)','EXECUTE') AS anon_request,
      has_function_privilege('authenticated','public.request_readiness_assignment(uuid,uuid,uuid)','EXECUTE') AS owner_request`)[0])
      .toEqual({ insert: false, update: false, delete: false, edit_history: false, fake_history: false, anon_request: false, owner_request: true });
  });
  it("enforces lifecycle and verified completion on all job writes", () => {
    expect(rows(`SELECT count(*)::int AS guards FROM pg_trigger WHERE tgrelid='public.execution_jobs'::regclass AND tgfoid='public.execution_job_guard()'::regprocedure AND NOT tgisinternal AND (tgtype & 4)>0 AND (tgtype & 16)>0`)[0]).toEqual({ guards: 1 });
    const definition = rows(`SELECT pg_get_functiondef('public.execution_job_guard()'::regprocedure) AS definition`)[0].definition;
    expect(definition).toContain("public.execution_transition_allowed(OLD.status,NEW.status)");
    expect(definition).toContain("OLD.status IN ('completed','cancelled')");
    expect(definition).toContain("NEW.output_json IS DISTINCT FROM public.build_readiness_report(NEW.input_json)");
    expect(definition).toContain("NEW.approved_input_version IS DISTINCT FROM NEW.input_version");
  });
  it("guards paid tools and retries without touching existing generation credits", () => {
    const definition = rows(`SELECT pg_get_functiondef('public.execution_job_guard()'::regprocedure) AS definition`)[0].definition;
    expect(definition).toContain("NEW.tool<>'blueprint_readiness_v1'");
    expect(definition).toContain("NEW.retry_count<>0 OR NEW.max_retries<>0");
    const constraints = rows(`SELECT pg_get_constraintdef(oid) AS definition FROM pg_constraint WHERE conrelid='public.execution_jobs'::regclass AND contype='c'`).map((r: { definition: string }) => r.definition).join(" ");
    for (const field of ["estimated_credits", "reserved_credits", "actual_credits"]) expect(constraints).toContain(`${field} = 0`);
  });
  it("keeps owner identity and agent restrictions on both entrypoints and read policies", () => {
    const result = rows(`SELECT proname,pg_get_functiondef(p.oid) AS definition FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND proname IN ('request_readiness_assignment','decide_readiness_assignment')`);
    expect(result).toHaveLength(2);
    for (const fn of result) { expect(fn.definition).toContain("auth.uid() IS NULL"); expect(fn.definition).toContain("client_id"); }
    expect(rows(`SELECT count(*)::int AS policies FROM pg_policies WHERE schemaname='public' AND tablename IN ('execution_jobs','execution_events') AND qual LIKE '%client_id%' AND qual LIKE '%auth.uid%'`)[0]).toEqual({ policies: 2 });
  });
  it("preserves event history against trusted server edits", () => {
    expect(rows(`SELECT count(*)::int AS guards FROM pg_trigger WHERE tgrelid='public.execution_events'::regclass AND tgfoid='public.execution_event_append_only()'::regprocedure AND NOT tgisinternal`)[0]).toEqual({ guards: 1 });
  });
});
