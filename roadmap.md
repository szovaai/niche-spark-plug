# Roadmap — PDF Empire AI MVP 3.0

## Current continuation — sales page and Phase 2.1B
- [x] Verify/refine the short sales page at 402×714 and desktop, retaining all prices and destinations; keep unpublished.
- [x] Add complete paginated financial activity and outstanding holds with owner-only, first-party reads and isolated tests.
- [x] Expose existing run-scoped spending limits with exact-scope owner confirmation; do not enable paid execution.
- [x] Verify financial screens, run regression/accounting tests and document remaining locked acceptance gaps. All 132 tests passed. Run selection and exact-scope confirmation cancellation verified with a removed zero-credit fixture; older-page traversal exercised in isolated PostgreSQL. Customer financial records untouched.

## Phase 2.1B — financial controls (current)
- [x] Audit and implement assignment accounting on the existing ledger; preserve balances and manual generation.
- [x] Implement the first financial increment: atomic holds, exactly-once settlement/release, zero-default account/business/run ceilings, owner freeze and retained uncertain holds. Paid execution remains locked; generalized revision cycles and evidence-based resolution remain unimplemented.
- [x] Exercise synthetic accounting and actual concurrent PostgreSQL connections, clean local fixtures, and run 127 passing tests (96 original + 31 new).
- [x] Add Credits & Usage, HQ emergency controls and deterministic owner-authorized Atlas summaries; verify real read-only desktop/mobile displays and confirmation cancellation. Freeze/settlement exercised in isolated PostgreSQL, not on real customer financial records.
- [x] Report the highest-priority working increment and exact continuation point; keep paid execution, providers, billing and publishing locked.
- Phase 2.1B remains partial: full proposal pricing/permission approvals for future paid tools, trusted provider metering/evidence, reconciliation resolution, per-revision accounting and live second-user/agent financial acceptance remain locked or planned. Do not start Phase 2.1C.

## Empire AI 2.1 — safe execution (January 2, 2027)
- [x] Audit existing architecture, authorization, credits, missions, Atlas and agent access.
- [x] Finish a working first increment: persistent zero-cost jobs, enforced lifecycle, version-bound approvals, append-only history and verified Blueprint Readiness Reports.
- [x] Verify first-party restrictions and owner actions, same-input idempotency, stale approval invalidation, terminal states, saved reports and mobile/desktop management; live second-user/agent-token checks remain unperformed.
- [x] Write the release roadmap and detailed completion/continuation report: .lovable/empire-ai-2.1-roadmap.md and Files completion report.
- Remaining release increments: paid reservation/budget safeguards (keep locked); durable asynchronous leased workers; full Approval Center and Production Board; Atlas natural-language dispatch; full recovery/concurrency tests. These are not completed by a zero-cost transactional workflow.
- Phases 2.2 Business DNA and evidence-backed intelligence; 2.3 product factory and independent QA; 2.4 Atlas orchestration; 2.5 commerce; 2.6 marketing; 2.7 external workforce; 2.8 bounded automation remain planned.
- Do not change pricing, redesign the sales page, publish, spend on AI, or enable external actions in this release.

## Empire AI 2.0 — all four starting areas (approved December 28)
- [x] Audit the uploaded brief against the app and publish a phased gap report.
- [x] Strengthen execution safeguards and check run controls; do not enable paid execution without enforceable reservations.
- [x] Rename the visible Nova assistant to Atlas and add conversation-first Business HQ controls using existing business memory.
- [x] Update the sales letter to match the new vision with honest availability labels.
- [x] Verify tests and desktop/mobile screens; report remaining external dependencies.
- Superseded by the complete Empire AI 2.1 brief received January 2, 2027. No paid inference or payment activation is authorized.
- Audit and phased roadmap: /mnt/documents/Empire_AI_2_0_Audit_and_Roadmap.md; 91 tests pass. Automatic execution remains deliberately locked; safe reservations, independent acceptance, real-agent verification and missing brief sections are open dependencies, not completed features.
Full audit: /mnt/documents/PDF_Empire_MVP3_Audit_and_Plan.md

## Empire AI 4.0 — Phase 1: Bring Your Own AI Agent (directive Dec 17; Phase 1 only)
- [x] Read-only agent tools on the existing MCP server: connection test, authorized businesses, blueprint, sales profile, manuscript, playbook, next task
- [x] AI Agents page (/agents): connection address and steps, per-business read access with expiry and revoke, tool list, agent activity
- [x] Owner-only access rules verified: two-account isolation, agent tokens cannot change access, 57 tests pass — /mnt/documents/Empire_AI_4_Phase1_Completion_Report.md
- [ ] Publish so the hosted agent address serves the new tools — needs the user to publish
- [ ] Verify a real agent (Grok Bot first) end to end — needs the user to connect one after publishing; no agent is marked verified until then
- [ ] Draft-generation tools (outline, section, sales letter, emails, submit for approval) — held until the published read-only tools pass a real-agent isolation test and the user approves credit use
- Phase 3 continuation is authorized by the Empire AI 2.0 request; external write tools remain gated by verification and a separately approved generation budget.

## Empire AI 4.0 Phase 2 — Programmable playbooks (approved Dec 17)
- [x] Digital Product Business Builder playbook v1.0.0: 18 steps with inputs, tools, outputs, completion criteria, dependencies, approval, budget and error recovery (src/lib/playbooks.ts)
- [x] Step status derived from existing mission records and blueprint; validation rules; 14 tests (71 total pass)
- [x] Agent tools: list_playbooks, get_active_playbook and get_next_task return the playbook; Playbook page at /playbook
- [x] Sales page: planned agent ecosystem and planned software integrations block under the first button
- [ ] Agent tools reach real agents only after the user publishes; not yet called by a real agent
- [ ] Playbook page checked only with an account that has no business; live progress is covered by unit tests only
- Steps 16 (tracking) and 18 (ViralDNA handoff) are confirmed by hand; no per-business version pinning yet.
- No paid generation, publishing or external account changes.

## Controlled complete-business-package validation — December 6 authorization
- [x] Read the isolated three-section product authorization and check spending controls before inference
- [x] Stop before billable generation: no project AI block limit exists; the workspace monthly AI block rule is disabled and is not a per-run reservation
- [x] Deliver /mnt/documents/PDF_Empire_Phase1_Validation_Preflight_2026-12-06.md with evidence, unperformed tests and recommended safeguards
- [ ] Execute the authorized package validation — blocked by inability to guarantee the seven-task-credit/six-metered-AI-credit run caps; no generation or deployment started
- No automatic retries of ambiguous/failed billable requests; no subsequent development, renaming, payments or customer-data changes authorized by this milestone.

## Read-only strategic audit — December 6 directive
- [x] Reconcile the new five-step/platform audit against current code, earlier inventory and completion reports
- [x] Inventory pages/components/functions/tables; classify verified, partial, missing and integration-blocked capabilities
- [x] Summarize existing security-scan results; fresh deep/supply-chain scans still needed via Security tab
- [x] Prepare complete-product test scope, runtime cost assumptions, reuse matrix and proposed 15-phase roadmap for review
- [x] Deliver /mnt/documents/PDF_Empire_Strategic_Audit_2026-12-06.md; 45 regression tests passed and public desktop/mobile pages checked without data changes
- [ ] Resume implementation only after strategic approval; do not rename PDF Empire, enable payments or run paid generation during this audit
- The previously approved 12-phase sequence and new 15-phase audit sequence are alternatives pending review; neither provisional pricing scenario is implemented.

## Master roadmap reconciliation — immediate directive (Nov 28)
- [x] Compare the current code with Phase 2 inventory and Phases 8–12 report; classify all master requirements and identify real gaps
- [ ] Verify/deploy thirteen specialized Sales Intelligence source extensions; paused by the later read-only audit directive (primary nine integrations already tested in part)
- [x] Prepare one controlled product/PDF test and report estimated runtime costs; execution requires separate approval
- [x] Report the revised 12-phase sequence alongside the new proposed 15-phase audit roadmap for review
- Do not start other phases during this reconciliation. The newer master directive supersedes the older payment and phase sequence.

## Phase 1 — Foundation (complete with read-only team review)
- [x] Business HQ page (/hq): welcome, next step, Discover→Grow progress, real-data metrics with empty states, AI team activity, business health
- [x] Approval Center, notifications, activity log storage
- [x] Team workspaces — owner plus invited read-only product reviewers; two-account acceptance/removal verified

## Waiting on the user
- Payment provider: Stripe is now preferred/proposed; platform subscriptions and merchant product revenue must be separate. Test commerce is revised Phase 6; no live activation without explicit approval.
- API access for ClickAdMedia, GitPage.site, TRAFFIQ AI, Xavro CRM
- Current plan prices (Founder $17 deal ended Jan 4 2026)

## Later phases
2 Create · 3 Sell · 4 Launch online · 5 Market & CRM · 6 Autopilot · 7 Admin & hardening

## Phase 2 — Multi-format Product Studio (approved Nov 28)
- [x] Add business-scoped checklists, swipe files, trackers and workbooks with editing and online saving
- [x] Reuse existing micro-product generation; add printable PDF, tracker CSV and product ZIP exports
- [x] Verify saving, export and reviewer restrictions without paid generation; 37 tests pass, paid multi-format generation remains unverified pending its separate budget

## Phase 3 — Digital Delivery & Customer Access (approved Nov 28)
- [x] Private product uploads and business-owned customer order records
- [x] Complimentary customer access, expiry and revocation; verified customer library with 60-second download links
- [x] Verified two-account isolation, real CSV download and revocation, desktop/mobile screens; 43 tests passed without AI usage or Paddle (phase3-validation-report.md)

## Audit (Nov 28)
- [x] Security, health, clutter audit — /mnt/documents/PDF_Empire_Full_Audit_2026-11-28.md
- [x] Consolidate duplicate department entries; legacy tools and links preserved (no destructive tool removal)
- [x] Deep scan findings fixed — /mnt/documents/PDF_Empire_Phase1_Security_Report.md

## Post-Audit Consolidation spec (12 phases, Nov 28)
- [x] Phase 1 security remediation
- [x] Phase 2 inventory — /mnt/documents/PDF_Empire_Phase2-7_Consolidation_Report.md
- [x] Phase 3 HQ is home after sign-in; departments + credits on HQ
- [x] Phases 4–7 department hubs (/discover-intel, /studio, /profit-studio, /copy-studio) + Sales Intelligence Profile
- [x] Feed Sales Intelligence Profile into nine copy tool prompts; deployed, 15 unit tests and 18 live rejection checks passed without inference
- [x] Phases 8–10, 12 — /mnt/documents/PDF_Empire_Phase8-12_Report.md
- [ ] Phase 11 full paid generation test — user said "Not now" (Nov 28); run only on their go-ahead

## Approved Functional Validation
- [x] A: Authorized server-side shared sales intelligence + tenant isolation + backward-compatible copy tool integration and no-inference tests
- [x] B smoke test: concept, avatar, outline, one section, cover, sales copy, welcome emails, funnel, draft PDF; 5 task credits charged
- [ ] B full product validation — remaining 24 sections and non-PDF deliverables need a separate approved generation budget
- [x] C: Same-business funnel and three welcome emails generated; downsell $9, upsell $29, bump $5 retained; no payments/publishing
- [x] D: Task transitions and released failed reservations verified during the controlled smoke test
- [x] E: Updated results — roadmap-validation-report.md; full-product and commercial tests remain separate

## All remaining next steps — approved Nov 28
- [x] Persist mission manuscripts and add a PDF export bridge; fixed text sanitizer stripping letters
- [x] Harden task pricing, exactly-once charging and concurrent reservations; deployed server-only RPCs, fixed prices and per-user locks (concurrency stress tests remain unrun)
- [x] Add same-business downsell page coverage and separate offer checkout links
- [x] Consolidate duplicate department entries, preserving saved links
- [x] Add business team membership and safe shared access (read-only reviewers)
- [x] Run the controlled live smoke test and report actual results — roadmap-validation-report.md

## Public sales experience redesign — January 2
- [ ] Replace the public-page narrative and layout with the 12-section premium transformation brief, preserving prices and destinations.
- [ ] Capture privacy-safe real Atlas/HQ previews and verify availability claims.
- [ ] Check desktop/mobile, ecosystem interaction, FAQ and CTA destinations. Keep unpublished.
