# Empire AI master development roadmap

## Constraints
Extend the existing app and Cloud data. Preserve customers, credits, missions, routes, approvals, manuscripts and agent access. No sales-page redesign, pricing changes, subscription activation, paid autonomous execution or public publishing in Phase 2.1. Every completed assignment needs a saved verified result. Research and metrics must not be fabricated.

## Phase 2.1A — delivered first working increment
- Private execution_jobs extend existing business_projects and optional playbook_runs. Legacy nova_tasks remains the manually invoked generation/credit record.
- Blueprint Readiness Report v1.0.0 checks eight saved planning decisions; no AI or provider calls. Saved structured result verified by deterministic recomputation before completion.
- First-party owner RPC actions only, exact source version approvals, idempotent creation/execution, terminal-state guards, status history, zero-charge constraints.
- HQ assignment cards/detail, approval, reject, change request, pause, cancel, refresh, status filters and paginated listing. Atlas links to saved report and assignment controls.
- Execution is one small PostgreSQL transaction on approval, not asynchronous background processing. All states and result commit together. Browser timers are not used.

## Phase 2.1B — highest-priority financial increment (January 2, 2027)
Implemented and verified: existing ledger remains the only balance; assignment holds and financial transaction history, atomic/idempotent reservation and settlement, zero-default account/business/run limits, owner-confirmed freeze/resume and budget changes, uncertain holds retained for reconciliation, service-only administrative aggregate. The original readiness assignment records zero-cost accounting. Legacy manual reservation shares the same lock and includes assignment holds; original manual finalization/release stay intact. No customer balance was changed.

Credits & Usage is available at /credits and main navigation, with real server aggregates, UTC/date/business filters, legacy charge labels, paginated 20-record activity and outstanding holds, account/business/run controls, deterministic Atlas financial context and assignment cost previews. Financial history survives business deletion; outstanding paid obligations prevent deletion. Provider costs/revenue/refunds are unavailable, not fabricated.

Verification: 127 tests passed including 26 isolated PostgreSQL accounting tests, 3 deployed permission tests and 2 deterministic summary tests. Two actual concurrent connections requesting 80 each from 100 permit one hold and leave 20 available. Synthetic 20 hold / 15 charge / 5 release ends at 85, no repeat charge. All local fixtures removed. Real preview desktop/mobile financial reads, filters, confirmation cancellation and HQ/Atlas links checked with no provider calls or financial writes.

Partial / locked: full material-approval versioning for future priced tools, provider boundary/metering, cumulative revision-cycle attribution, evidence-based reconciliation/refunds, administrative UI and real second-user/agent-token financial acceptance. Synthetic contracts exist only in the isolated test database; production prices contain only the free readiness tool. Existing job and planning-run guards continue to reject paid execution.

## January 2 continuation — history and run controls
- Read-only financial_history_page adds timestamp/ID keyset pages for all financial activity and current outstanding holds, with first-party owner authentication and explicit business ownership. Assignment charges appear once and link to their actual assignment. No balance or financial record is mutated.
- Credits & Usage exposes older/latest pages with URL cursors, filtered activity and date-independent current obligations. Latest refresh establishes a fresh upper bound. Account summaries remain separate from paginated records.
- Existing run-scoped spending limits are selectable only from owned runs in the selected business. Confirmation displays the exact scope and ID. Changing these controls cannot enable paid execution or alter the planning run’s locked zero-credit ceiling.
- Sales-page refinements were separately authorized; its first-product journey, four prices and destinations stay intact. Desktop and 402×714 checks passed. Nothing published.
- Verification: all 132 tests passed, including 30 isolated accounting tests and deployed history permissions. A disposable zero-credit planning run exercised live selection and exact-scope confirmation cancellation, then was deleted. Older records were exercised with synthetic PostgreSQL fixtures; the live account has no older current-period activity.
- Remaining acceptance: full priced proposal approval, provider metering and evidence-based reconciliation, revision accounting, real external-agent and second-user tokens. Keep these locked. No Phase 2.1C work authorized.

## Exact continuation point — finish Phase 2.1B before any Phase 2.1C
0. Close the remaining financial acceptance gaps above; use isolated fixtures and actual material proposal contracts. Do not enable providers, paid autonomy, billing or external financial writes. Do not automatically start Phase 2.1C.

## Remaining Phase 2.1 work (not started this increment)
1. Finish full paid-tool material approval and trusted evidence verification. Assignment accounting and concurrency safeguards now exist, but paid customer tools remain unavailable and provider metering/resolution unimplemented.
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
