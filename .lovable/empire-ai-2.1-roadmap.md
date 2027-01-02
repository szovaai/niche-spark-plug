# Empire AI master development roadmap

## Constraints
Extend the existing app and Cloud data. Preserve customers, credits, missions, routes, approvals, manuscripts and agent access. No sales-page redesign, pricing changes, subscription activation, paid autonomous execution or public publishing in Phase 2.1. Every completed assignment needs a saved verified result. Research and metrics must not be fabricated.

## Phase 2.1A — delivered first working increment
- Private execution_jobs extend existing business_projects and optional playbook_runs. Legacy nova_tasks remains the manually invoked generation/credit record.
- Blueprint Readiness Report v1.0.0 checks eight saved planning decisions; no AI or provider calls. Saved structured result verified by deterministic recomputation before completion.
- First-party owner RPC actions only, exact source version approvals, idempotent creation/execution, terminal-state guards, status history, zero-charge constraints.
- HQ assignment cards/detail, approval, reject, change request, pause, cancel, refresh, status filters and paginated listing. Atlas links to saved report and assignment controls.
- Execution is one small PostgreSQL transaction on approval, not asynchronous background processing. All states and result commit together. Browser timers are not used.

## Exact continuation point — finish Phase 2.1, not Phase 2.2
1. Extend canonical credit reservations with assignment/run attribution, business/daily/monthly ceilings, freeze and reconciliation. Do not flip existing automatic-execution locks. Preserve legacy manual tools and their credits. Concurrent paid reservation/finalization tests are mandatory before availability.
2. Implement an event-woken durable queue only with supported infrastructure. Current database has no pg_cron/pgmq/pg_net extensions; no scheduler was enabled. Introduce atomic claims, leases, heartbeat, dependencies, bounded concurrency, retry limits and safe cancellation. Keep unsupported tools locked. No permanent polling queue.
3. Generalize Approval Center with immutable material proposals (inputs, costs, permissions and destinations), and central emergency freeze. Approval must not bypass locks.
4. Extend Production Board, full history navigation, business emergency pause and role registry with least-privilege tool contracts. Avoid representing inactive roles as autonomous agents.
5. Add constrained Atlas natural-language proposal dispatch to the same authenticated RPC boundary; chat text alone must not execute or report completion. Keep paid inference separate and explicitly budgeted.
6. Full end-to-end acceptance: second user and actual agent-token isolation; concurrent duplicate requests; input edit races; run pause/cancel races; no reopening cancelled work; output tamper rejection; append-only events; durable processing after browser closure; lease expiry, ambiguous failures and reconciliation; logout/login persistence; regression tests and phone checks. Remove isolated test records.

## Future release phases (planned only)
- 2.2: Unified approved Business DNA on existing records, provenance, versioning, dependent-asset review; evidence-classified market intelligence with verified authorized sources.
- 2.3: E-books, workbooks, checklists, toolkits and templates; reusable versioned production playbooks, complete packages, independent QA and bounded revision loops.
- 2.4: Atlas coordinates supported authorized assignments conversationally; every execution statement references real records and outputs.
- 2.5: Platform subscriptions separate from merchant sales; secure checkout, delivery, refunds, revenue and conversion tracking. Proposed future Explorer Free / Creator $29 / Entrepreneur $79 / Empire $199 per month remain unapproved commercial changes.
- 2.6: Approved marketing strategy/content/campaigns and performance. ViralDNA, TrafficPins, ScoreNiche planned pending verified access; HeyCatch evaluated for acquisition, not presumed to offer an API.
- 2.7: Preserve read-only OAuth/MCP catalog; verify actual external clients and close access issues before any writes or spending. Business-scoped expiring/revocable grants, approvals and audit remain mandatory.
- 2.8: Gradual autonomy only within owner permissions, measured budgets, verified outputs, approvals and emergency stops.
