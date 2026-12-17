import { describe, expect, it } from "vitest";
import { DIGITAL_PRODUCT_PLAYBOOK as PB, PLAYBOOKS, describeStep, nextStep, playbookProgress, resolvePlaybook, validatePlaybook, type Playbook } from "./playbooks";

const done = (...keys: string[]) => keys.map((k) => ({ mission_id: k.split(":")[0], task_key: k.split(":")[1], status: "done" }));
const facts = (tasks = done(), signals: ("blueprint_saved" | "audience_defined")[] = [], missions: { mission_id: string; status: string }[] = []) => ({ tasks, signals, missions });
const clone = (): Playbook => JSON.parse(JSON.stringify(PB));

describe("the Digital Product Business Builder playbook", () => {
  it("has the 18 steps in the directed order", () => {
    expect(PB.steps.map((s) => s.title)).toEqual([
      "Research the market", "Identify underserved customer needs", "Validate demand and competing offers",
      "Define the target audience", "Create the business blueprint", "Design the digital product",
      "Generate and quality-check the product", "Create branding and product packaging",
      "Develop pricing and offer architecture", "Write sales letters and VSL scripts",
      "Create relevant order bumps and upsells", "Prepare storefront or sales funnel content",
      "Generate storytelling-based welcome emails", "Generate ongoing value-based email sequences",
      "Configure checkout and delivery", "Install approved tracking", "Verify launch readiness", "Prepare ViralDNA handoff",
    ]);
  });
  it("is valid: every step defines inputs, tools, outputs, criteria, dependencies, approval, budget and recovery", () => {
    for (const pb of PLAYBOOKS) expect(validatePlaybook(pb)).toEqual([]);
  });
  it("lets no agent spend credits on any step", () => {
    expect(PB.steps.every((s) => s.budget.agent_credit_limit === 0)).toBe(true);
  });
  it("requires the owner for publishing, payments, emails, tracking and data handoff", () => {
    for (const id of ["storefront-content", "checkout-delivery", "value-emails", "install-tracking", "verify-readiness", "viraldna-handoff"]) {
      expect(PB.steps.find((s) => s.id === id)!.approval).toMatchObject({ level: "owner_required", high_consequence: true });
    }
  });
});

describe("playbook validation", () => {
  it("rejects a dependency on a later or missing step", () => {
    const pb = clone();
    pb.steps[0].depends_on = ["identify-needs"];
    expect(validatePlaybook(pb).join()).toContain("not an earlier step");
  });
  it("rejects duplicate ids, unknown tools, unknown mission tasks and bad versions", () => {
    const pb = clone();
    pb.version = "v2";
    pb.steps[1].id = pb.steps[0].id;
    pb.steps[2].tools.agent = ["delete_everything"];
    pb.steps[3].tracks = ["m99:nope"];
    const errors = validatePlaybook(pb).join();
    for (const text of ["major.minor.patch", "duplicate step id", "unknown agent tool", "unknown mission task"]) expect(errors).toContain(text);
  });
  it("rejects a high-consequence step that does not require the owner", () => {
    const pb = clone();
    pb.steps.find((s) => s.id === "checkout-delivery")!.approval.level = "owner_review";
    expect(validatePlaybook(pb).join()).toContain("must require the owner");
  });
  it("rejects a step with no completion criteria", () => {
    const pb = clone();
    pb.steps[4].completion_criteria = [];
    expect(validatePlaybook(pb).join()).toContain("completion_criteria is empty");
  });
});

describe("playbook progress for a business", () => {
  it("starts with only the first step ready and the rest blocked", () => {
    const state = resolvePlaybook(PB, facts());
    expect(state["research-market"].status).toBe("ready");
    expect(state["identify-needs"]).toMatchObject({ status: "blocked", waiting_on: ["research-market"] });
    expect(nextStep(PB, state)!.id).toBe("research-market");
    expect(playbookProgress(PB, state)).toEqual({ complete: 0, tracked: 16, total: 18 });
  });
  it("completes a step only when all of its tasks are done", () => {
    const partial = resolvePlaybook(PB, facts(done("m1:run_opportunity_research", "m1:review_shortlist")));
    expect(partial["research-market"].status).toBe("complete");
    expect(partial["identify-needs"].status).toBe("ready");
    const full = resolvePlaybook(PB, facts(done("m1:run_opportunity_research", "m1:review_shortlist", "m1:select_opportunity")));
    expect(full["identify-needs"].status).toBe("complete");
    expect(nextStep(PB, full)!.id).toBe("validate-demand");
  });
  it("counts a completed mission as all of its tasks", () => {
    const state = resolvePlaybook(PB, facts([], [], [{ mission_id: "m1", status: "complete" }]));
    expect(state["identify-needs"].status).toBe("complete");
  });
  it("uses saved blueprint facts for the audience and blueprint steps", () => {
    const tasks = done("m1:run_opportunity_research", "m1:review_shortlist", "m1:select_opportunity", "m2:validation_report", "m2:review_scores", "m2:approve_problem");
    expect(resolvePlaybook(PB, facts(tasks))["define-audience"].status).toBe("ready");
    const state = resolvePlaybook(PB, facts(tasks, ["audience_defined", "blueprint_saved"]));
    expect(state["define-audience"].status).toBe("complete");
    expect(state["create-blueprint"].status).toBe("complete");
    expect(nextStep(PB, state)!.id).toBe("design-product");
  });
  it("never marks a manual step complete and never lets it block launch readiness", () => {
    const all = PB.steps.flatMap((s) => s.tracks);
    const state = resolvePlaybook(PB, facts(done(...all.filter((k) => k !== "m10:launch_checklist")), ["audience_defined", "blueprint_saved"]));
    expect(state["install-tracking"]).toMatchObject({ status: "ready", tracked: false });
    expect(state["verify-readiness"].status).toBe("ready");
    expect(nextStep(PB, state)!.id).toBe("verify-readiness");
  });
  it("points at the manual steps only after every tracked step is complete", () => {
    const state = resolvePlaybook(PB, facts(done(...PB.steps.flatMap((s) => s.tracks)), ["audience_defined", "blueprint_saved"]));
    expect(playbookProgress(PB, state)).toEqual({ complete: 16, tracked: 16, total: 18 });
    expect(nextStep(PB, state)!.id).toBe("install-tracking");
  });
  it("tells an agent which tools of a step are locked", () => {
    const step = PB.steps.find((s) => s.id === "sales-letter")!;
    const out = describeStep(step, resolvePlaybook(PB, facts())[step.id]);
    expect(out.tools.agent).toContainEqual({ name: "generate_sales_letter", status: "locked" });
    expect(out.tools.agent).toContainEqual({ name: "get_business_blueprint", status: "available" });
  });
});
