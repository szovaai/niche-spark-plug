// Programmable business playbooks (Empire AI 4.0, Phase 2).
// Pure module: one versioned, machine-readable definition shared by the agent tools
// (server) and the Playbook page (browser). Progress comes from the existing mission
// records, so nothing is stored twice.
import { AGENT_TOOLS } from "./agentAccess";
import { MISSIONS } from "./missions";

export type ApprovalLevel = "none" | "owner_review" | "owner_required";

export interface PlaybookStep {
  id: string;
  order: number;
  title: string;
  goal: string;
  required_inputs: string[];
  tools: { agent: string[]; app: { label: string; path: string }[] };
  expected_outputs: string[];
  completion_criteria: string[];
  depends_on: string[];
  /** high_consequence steps (publishing, payments, messages to real people, tracking, data sharing) need the owner in every run mode. */
  approval: { level: ApprovalLevel; reason: string; high_consequence: boolean };
  budget: { spends_credits: boolean; agent_credit_limit: number; note: string };
  error_recovery: string[];
  /** "mission:task" keys whose completion marks the step done. */
  tracks: string[];
  /** Saved-data facts that mark the step done when no mission task covers it. */
  signals: PlaybookSignal[];
}

export type PlaybookSignal = "blueprint_saved" | "audience_defined";

export interface Playbook {
  id: string;
  title: string;
  version: string;
  summary: string;
  steps: PlaybookStep[];
}

const READ = ["get_business_blueprint", "get_sales_intelligence_profile", "get_next_task"];
const RETRY = "If a generation fails, no credit is charged for it. Do not retry automatically: report the failure to the owner.";
const NO_SPEND = { spends_credits: false, agent_credit_limit: 0, note: "No credits are needed for this step." };
const SPEND = { spends_credits: true, agent_credit_limit: 0, note: "Generation uses the owner's credits at prices set by the platform. Agents cannot spend credits yet." };

type StepInput = Omit<PlaybookStep, "order" | "budget" | "tools" | "signals" | "approval"> & {
  agent?: string[]; app?: [string, string][]; spend?: boolean; signals?: PlaybookSignal[];
  approval?: [ApprovalLevel, string];
};
const NONE: [ApprovalLevel, string] = ["none", "Research and drafts can be redone at any time."];

const HIGH_CONSEQUENCE = new Set(["storefront-content", "value-emails", "checkout-delivery", "install-tracking", "verify-readiness", "viraldna-handoff"]);

const define = (steps: StepInput[]): PlaybookStep[] =>
  steps.map(({ agent, app, spend, signals, approval, ...s }, i) => ({
    ...s,
    order: i + 1,
    tools: { agent: agent ?? READ, app: (app ?? []).map(([label, path]) => ({ label, path })) },
    approval: { level: (approval ?? NONE)[0], reason: (approval ?? NONE)[1], high_consequence: HIGH_CONSEQUENCE.has(s.id) },
    budget: spend ? SPEND : NO_SPEND,
    signals: signals ?? [],
  }));

export const DIGITAL_PRODUCT_PLAYBOOK: Playbook = {
  id: "digital-product-business-builder",
  title: "Digital Product Business Builder",
  version: "1.1.0",
  summary: "Eighteen ordered steps that take one business from market research to a launch-ready digital product.",
  steps: define([
    {
      id: "research-market", title: "Research the market",
      goal: "Find markets with real demand that fit the founder.",
      required_inputs: ["Founder profile (skills, time, budget, goals)"],
      app: [["Opportunity Intelligence", "/discover-intel"]], spend: true,
      expected_outputs: ["A scored shortlist of market opportunities"],
      completion_criteria: ["Opportunity research has been run for this business"],
      depends_on: [], tracks: ["m1:run_opportunity_research"],
      error_recovery: [RETRY, "If no opportunity fits, refine the founder profile and run the research again."],
    },
    {
      id: "identify-needs", title: "Identify underserved customer needs",
      goal: "Choose one opportunity with a clear unmet need.",
      required_inputs: ["Opportunity shortlist"],
      app: [["Opportunity Intelligence", "/discover-intel"]],
      expected_outputs: ["One selected opportunity saved to the Business Blueprint"],
      completion_criteria: ["The shortlist was reviewed", "One opportunity is selected"],
      depends_on: ["research-market"], tracks: ["m1:review_shortlist", "m1:select_opportunity"],
      approval: ["owner_required", "Only the owner chooses which market the business enters."],
      error_recovery: ["If the owner rejects every option, return to market research."],
    },
    {
      id: "validate-demand", title: "Validate demand and competing offers",
      goal: "Confirm the problem is real, specific and worth solving.",
      required_inputs: ["Selected opportunity"], spend: true,
      expected_outputs: ["Validation report with demand, urgency, competition and monetization scores"],
      completion_criteria: ["Validation report generated", "Scores reviewed", "Problem statement approved"],
      depends_on: ["identify-needs"], tracks: ["m2:validation_report", "m2:review_scores", "m2:approve_problem"],
      approval: ["owner_required", "The owner approves the validated problem before anything is built."],
      error_recovery: [RETRY, "If validation is weak, go back and select a different opportunity."],
    },
    {
      id: "define-audience", title: "Define the target audience",
      goal: "Describe exactly who the product is for.",
      required_inputs: ["Approved problem statement"],
      app: [["Sales Copy Intelligence", "/copy-studio"]],
      expected_outputs: ["Target audience saved in the Business Blueprint"],
      completion_criteria: ["The Business Blueprint names a target audience"],
      depends_on: ["validate-demand"], tracks: [], signals: ["audience_defined"],
      approval: ["owner_review", "Every later asset is written for this audience."],
      error_recovery: ["If the audience is too broad, narrow it to one buyer with one problem."],
    },
    {
      id: "create-blueprint", title: "Create the business blueprint",
      goal: "Record the business decisions every tool and agent reads.",
      required_inputs: ["Niche", "Target audience", "Customer problem"],
      expected_outputs: ["Saved Business Blueprint"],
      completion_criteria: ["A Business Blueprint exists for this business"],
      depends_on: ["define-audience"], tracks: [], signals: ["blueprint_saved"],
      approval: ["owner_review", "The blueprint is the single source of truth for the business."],
      error_recovery: ["If fields are missing, ask the owner instead of inventing facts."],
    },
    {
      id: "design-product", title: "Design the digital product",
      goal: "Pick one focused product concept and brief.",
      required_inputs: ["Business Blueprint"], app: [["Product Studio", "/studio"]], spend: true,
      expected_outputs: ["Three product concepts", "One approved Product Brief"],
      completion_criteria: ["Concepts generated", "Concepts compared", "Product Brief approved"],
      depends_on: ["create-blueprint"], tracks: ["m3:generate_concepts", "m3:compare_concepts", "m3:approve_brief"],
      approval: ["owner_required", "The owner picks the product they will put their name on."],
      error_recovery: [RETRY, "If no concept fits, revise the blueprint's product promise and generate again."],
    },
    {
      id: "generate-product", title: "Generate and quality-check the product",
      goal: "Draft the product section by section and review each one.",
      required_inputs: ["Approved Product Brief"],
      agent: [...READ, "get_product_manuscript", "generate_product_outline", "generate_product_section"],
      app: [["Product Studio", "/studio"]], spend: true,
      expected_outputs: ["Approved outline", "Saved manuscript with every section drafted"],
      completion_criteria: ["Outline approved", "All sections drafted"],
      depends_on: ["design-product"], tracks: ["m4:outline_approved", "m4:draft_sections"],
      approval: ["owner_required", "The outline is approved before any section is written."],
      error_recovery: [RETRY, "Saved sections are kept: continue from the first missing section instead of starting over."],
    },
    {
      id: "brand-packaging", title: "Create branding and product packaging",
      goal: "Give the product a cover, a polished finish and an export package.",
      required_inputs: ["Drafted manuscript", "Brand voice and colors"],
      agent: [...READ, "get_product_manuscript"], app: [["Product Studio", "/studio"]], spend: true,
      expected_outputs: ["Product cover", "Export package (PDF and source files)"],
      completion_criteria: ["Final polish and cover done", "Export package ready"],
      depends_on: ["generate-product"], tracks: ["m4:final_polish", "m4:export_ready"],
      approval: ["owner_review", "The owner checks the finished product before it is packaged."],
      error_recovery: [RETRY, "If an export looks wrong, export again from the saved manuscript."],
    },
    {
      id: "pricing-offer", title: "Develop pricing and offer architecture",
      goal: "Turn the product into an offer with a price, bonuses and guarantee.",
      required_inputs: ["Finished product", "Business Blueprint"], app: [["Funnel & Profit Studio", "/profit-studio"]], spend: true,
      expected_outputs: ["Offer map", "Price and guarantee decision"],
      completion_criteria: ["Offer map drafted", "Pricing and guarantee decided", "Offer architecture approved"],
      depends_on: ["brand-packaging"], tracks: ["m5:offer_map", "m5:pricing_decided", "m5:approve_offer"],
      approval: ["owner_required", "Prices and guarantees are commitments only the owner can make."],
      error_recovery: [RETRY, "Never invent bonuses, proof or discounts that the owner has not confirmed."],
    },
    {
      id: "sales-letter", title: "Write sales letters and VSL scripts",
      goal: "Produce the main sales message from the saved business facts.",
      required_inputs: ["Approved offer", "Sales Intelligence Profile"],
      agent: [...READ, "generate_sales_letter"], app: [["Sales Copy Intelligence", "/copy-studio"]], spend: true,
      expected_outputs: ["Long-form sales letter", "Video sales letter script"],
      completion_criteria: ["Sales page generated"],
      depends_on: ["pricing-offer"], tracks: ["m6:sales_page"],
      approval: ["owner_review", "The owner confirms every claim is true before it is used."],
      error_recovery: [RETRY, "If the copy uses facts missing from the profile, fill in the profile first."],
    },
    {
      id: "bumps-upsells", title: "Create relevant order bumps and upsells",
      goal: "Add only offers that genuinely extend the main product.",
      required_inputs: ["Approved offer", "Sales letter"], app: [["Funnel & Profit Studio", "/profit-studio"]], spend: true,
      expected_outputs: ["Checkout, order bump and upsell copy"],
      completion_criteria: ["Checkout, bump and upsell copy generated", "Core assets approved"],
      depends_on: ["sales-letter"], tracks: ["m6:checkout_copy", "m6:approve_assets"],
      approval: ["owner_required", "The owner approves the sales assets before a funnel is built."],
      error_recovery: [RETRY, "An offer the business does not have is left out, never made up."],
    },
    {
      id: "storefront-content", title: "Prepare storefront or sales funnel content",
      goal: "Choose where the product is sold and prepare its pages.",
      required_inputs: ["Approved sales assets"], app: [["Funnel & Profit Studio", "/profit-studio"], ["Website & Commerce", "/tools/shopify-launch"]],
      expected_outputs: ["Chosen funnel path", "Completed platform checklist"],
      completion_criteria: ["Funnel path selected", "Platform checklist complete"],
      depends_on: ["bumps-upsells"], tracks: ["m7:funnel_path", "m7:platform_setup"],
      approval: ["owner_required", "Publishing anything is always the owner's decision."],
      error_recovery: ["External store platforms are not connected yet: page content is prepared here and placed by hand."],
    },
    {
      id: "welcome-emails", title: "Generate storytelling-based welcome emails",
      goal: "Write the welcome sequence new subscribers receive.",
      required_inputs: ["Sales Intelligence Profile", "Approved offer"],
      agent: [...READ, "generate_email_sequence"], spend: true,
      expected_outputs: ["Welcome email sequence"],
      completion_criteria: ["Email campaigns generated"],
      depends_on: ["pricing-offer"], tracks: ["m8:generate_campaigns"],
      error_recovery: [RETRY],
    },
    {
      id: "value-emails", title: "Generate ongoing value-based email sequences",
      goal: "Review and approve the ongoing email sequences.",
      required_inputs: ["Generated email campaigns"],
      agent: [...READ, "generate_email_sequence", "submit_work_for_approval"],
      expected_outputs: ["Approved email sequences"],
      completion_criteria: ["Sequences reviewed and approved"],
      depends_on: ["welcome-emails"], tracks: ["m8:review_emails"],
      approval: ["owner_required", "No email is sent to real people without the owner's approval."],
      error_recovery: ["Emails are drafts only: nothing here sends messages."],
    },
    {
      id: "checkout-delivery", title: "Configure checkout and delivery",
      goal: "Connect payment and make sure buyers receive the product.",
      required_inputs: ["Export package", "Chosen funnel path"], app: [["Product Delivery", "/delivery"]],
      expected_outputs: ["Private product files uploaded", "A tested payment"],
      completion_criteria: ["Payments connected and a test transaction completed"],
      depends_on: ["storefront-content", "brand-packaging"], tracks: ["m7:payments_connected"],
      approval: ["owner_required", "Payments and customer access always need the owner."],
      error_recovery: ["Built-in checkout is not connected yet: the owner connects their own payment platform by hand."],
    },
    {
      id: "install-tracking", title: "Install approved tracking",
      goal: "Add only the tracking the owner has approved.",
      required_inputs: ["Live sales page or store"],
      expected_outputs: ["Approved tracking installed"],
      completion_criteria: ["The owner confirms tracking is installed (not tracked automatically yet)"],
      depends_on: ["storefront-content"], tracks: [],
      approval: ["owner_required", "Tracking visitors needs the owner's explicit approval."],
      error_recovery: ["This is a manual step: tell the owner what to install and where."],
    },
    {
      id: "verify-readiness", title: "Verify launch readiness",
      goal: "Check every launch requirement before going live.",
      required_inputs: ["Approved sales assets", "Approved emails", "Working checkout and delivery"],
      app: [["Launch Checklist", "/tools/checklist"]],
      expected_outputs: ["Completed launch checklist"],
      completion_criteria: ["Launch checklist complete"],
      depends_on: ["bumps-upsells", "value-emails", "checkout-delivery", "install-tracking"], tracks: ["m10:launch_checklist"],
      approval: ["owner_required", "Only the owner decides to go live."],
      error_recovery: ["If an item fails, return to the step that produces it."],
    },
    {
      id: "viraldna-handoff", title: "Prepare ViralDNA handoff",
      goal: "Package the launch facts for marketing.",
      required_inputs: ["Completed launch checklist"],
      expected_outputs: ["Launch summary for the marketing team"],
      completion_criteria: ["The owner confirms the handoff (not tracked automatically yet)"],
      depends_on: ["verify-readiness"], tracks: [],
      approval: ["owner_required", "Sharing business data with another app needs the owner."],
      error_recovery: ["ViralDNA is not connected yet: this is a manual step."],
    },
  ]),
};

export const PLAYBOOKS: Playbook[] = [DIGITAL_PRODUCT_PLAYBOOK];
export const getPlaybook = (id: string) => PLAYBOOKS.find((p) => p.id === id) ?? null;

/** Returns every rule a playbook breaks; an empty list means it is safe to serve. */
export function validatePlaybook(pb: Playbook): string[] {
  const errors: string[] = [];
  if (!/^\d+\.\d+\.\d+$/.test(pb.version)) errors.push("version must be major.minor.patch");
  if (pb.steps.length === 0) errors.push("playbook has no steps");
  const toolNames = new Set(AGENT_TOOLS.map((t) => t.name));
  const taskKeys = new Set(MISSIONS.flatMap((m) => m.tasks.map((t) => `${m.id}:${t.key}`)));
  const seen = new Set<string>();
  pb.steps.forEach((s, i) => {
    if (seen.has(s.id)) errors.push(`${s.id}: duplicate step id`);
    if (s.order !== i + 1) errors.push(`${s.id}: order must be ${i + 1}`);
    for (const dep of s.depends_on) if (!seen.has(dep)) errors.push(`${s.id}: depends on "${dep}", which is not an earlier step`);
    const lists = { required_inputs: s.required_inputs, expected_outputs: s.expected_outputs, completion_criteria: s.completion_criteria, error_recovery: s.error_recovery, "tools.agent": s.tools.agent };
    for (const [name, list] of Object.entries(lists)) if (list.length === 0 || list.some((v) => !v.trim())) errors.push(`${s.id}: ${name} is empty`);
    if (!s.title.trim() || !s.goal.trim() || !s.approval.reason.trim() || !s.budget.note.trim()) errors.push(`${s.id}: missing text`);
    for (const t of s.tools.agent) if (!toolNames.has(t)) errors.push(`${s.id}: unknown agent tool "${t}"`);
    for (const t of s.tracks) if (!taskKeys.has(t)) errors.push(`${s.id}: unknown mission task "${t}"`);
    if (s.approval.high_consequence && s.approval.level !== "owner_required") errors.push(`${s.id}: a high-consequence step must require the owner`);
    if (s.budget.agent_credit_limit < 0) errors.push(`${s.id}: negative credit limit`);
    seen.add(s.id);
  });
  return errors;
}

export type StepStatus = "complete" | "ready" | "blocked";
export interface StepState {
  status: StepStatus;
  /** False when the app cannot yet tell whether the step is done; the owner confirms it by hand. */
  tracked: boolean;
  waiting_on: string[];
}
export interface PlaybookFacts {
  missions: { mission_id: string; status: string }[];
  tasks: { mission_id: string; task_key: string; status: string }[];
  signals: PlaybookSignal[];
}

/** Works out each step's status from saved mission records. Manual steps never block later ones. */
export function resolvePlaybook(pb: Playbook, facts: PlaybookFacts): Record<string, StepState> {
  const missionDone = new Set(facts.missions.filter((m) => m.status === "complete").map((m) => m.mission_id));
  const taskDone = new Set(facts.tasks.filter((t) => t.status === "done" || t.status === "skipped").map((t) => `${t.mission_id}:${t.task_key}`));
  const signals = new Set(facts.signals);
  const state: Record<string, StepState> = {};
  for (const s of pb.steps) {
    const tracked = s.tracks.length > 0 || s.signals.length > 0;
    const done = tracked
      && s.tracks.every((t) => taskDone.has(t) || missionDone.has(t.split(":")[0]))
      && s.signals.every((sig) => signals.has(sig));
    const waiting_on = s.depends_on.filter((d) => state[d].tracked && state[d].status !== "complete");
    state[s.id] = { tracked, waiting_on, status: done ? "complete" : waiting_on.length ? "blocked" : "ready" };
  }
  return state;
}

/** The first step that can be worked on now, or null when every tracked step is complete. */
export function nextStep(pb: Playbook, state: Record<string, StepState>): PlaybookStep | null {
  return pb.steps.find((s) => state[s.id].tracked && state[s.id].status === "ready")
    ?? pb.steps.find((s) => !state[s.id].tracked && state[s.id].status === "ready" && pb.steps.every((o) => !state[o.id].tracked || state[o.id].status === "complete"))
    ?? null;
}

/** What an agent receives: the step definition, its live status and which of its tools are usable today. */
export function describeStep(s: PlaybookStep, st: StepState) {
  return {
    ...s,
    status: st.status,
    tracked: st.tracked,
    waiting_on: st.waiting_on,
    tools: {
      app: s.tools.app,
      agent: s.tools.agent.map((name) => ({ name, status: AGENT_TOOLS.find((t) => t.name === name)?.status ?? "locked" })),
    },
  };
}

export function playbookProgress(pb: Playbook, state: Record<string, StepState>) {
  const tracked = pb.steps.filter((s) => state[s.id].tracked);
  const complete = tracked.filter((s) => state[s.id].status === "complete").length;
  return { complete, tracked: tracked.length, total: pb.steps.length };
}
