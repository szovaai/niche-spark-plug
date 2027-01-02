import { describe, expect, it } from "vitest";
import { AUTOMATIC_EXECUTION_ENABLED, canTransition, needsApproval, planRun, runSpend, validCeiling, type PlaybookRun, type RunMode } from "./execution";
import { DIGITAL_PRODUCT_PLAYBOOK as PB, resolvePlaybook } from "./playbooks";

const step = (id: string) => PB.steps.find((s) => s.id === id)!;
const run = (over: Partial<PlaybookRun> = {}): PlaybookRun => ({ id: "r", mode: "guided", status: "active", credit_ceiling: 0, ...over });
const done = (...keys: string[]) => keys.map((k) => ({ mission_id: k.split(":")[0], task_key: k.split(":")[1], status: "done" }));
const stateAfter = (...keys: string[]) => resolvePlaybook(PB, { tasks: done(...keys), missions: [], signals: ["audience_defined", "blueprint_saved"] });
const HIGH = ["storefront-content", "value-emails", "checkout-delivery", "install-tracking", "verify-readiness", "viraldna-handoff"];

describe("approval checkpoints by mode", () => {
  it("guided: the owner approves every step", () => {
    expect(PB.steps.every((s) => needsApproval(s, "guided"))).toBe(true);
  });
  it("assisted: research and drafts go ahead, decisions wait for the owner", () => {
    expect(needsApproval(step("research-market"), "assisted")).toBe(false);
    expect(needsApproval(step("sales-letter"), "assisted")).toBe(false);
    expect(needsApproval(step("identify-needs"), "assisted")).toBe(true);
    expect(needsApproval(step("pricing-offer"), "assisted")).toBe(true);
  });
  it("autopilot never skips owner decisions or high-consequence approvals", () => {
    expect(needsApproval(step("pricing-offer"), "autopilot")).toBe(true);
    expect(needsApproval(step("identify-needs"), "autopilot")).toBe(true);
    expect(needsApproval(step("research-market"), "autopilot")).toBe(false);
  });
  it("no mode skips approval for publishing, payments, emails, tracking or data sharing", () => {
    for (const mode of ["guided", "assisted", "autopilot"] as RunMode[]) {
      for (const id of HIGH) expect(needsApproval(step(id), mode)).toBe(true);
    }
  });
});

describe("pause, resume and cancel", () => {
  it("allows pause, resume and cancel, but not unverified completion", () => {
    expect(canTransition("active", "paused")).toBe(true);
    expect(canTransition("paused", "active")).toBe(true);
    expect(canTransition("active", "cancelled")).toBe(true);
    expect(canTransition("paused", "cancelled")).toBe(true);
    expect(canTransition("active", "completed")).toBe(false);
  });
  it("never reopens a cancelled or completed run, and never completes a paused one", () => {
    for (const to of ["active", "paused", "cancelled", "completed"] as const) {
      expect(canTransition("cancelled", to)).toBe(false);
      expect(canTransition("completed", to)).toBe(false);
    }
    expect(canTransition("paused", "completed")).toBe(false);
  });
  it("a paused or cancelled run does nothing", () => {
    expect(planRun(PB, run({ status: "paused", mode: "autopilot", credit_ceiling: 100 }), stateAfter(), [], 0)).toEqual({ kind: "paused" });
    expect(planRun(PB, run({ status: "cancelled" }), stateAfter(), [], 0)).toEqual({ kind: "cancelled" });
  });
});

describe("what a run does next", () => {
  it("guided waits for approval of the first step, then for a spending ceiling", () => {
    expect(planRun(PB, run(), stateAfter(), [], 0)).toMatchObject({ kind: "approve", step: { id: "research-market" } });
    expect(planRun(PB, run(), stateAfter(), ["research-market"], 0)).toMatchObject({ kind: "execution_locked", step: { id: "research-market" } });
  });
  it("never clears a step that spends credits while automatic execution is locked, in any mode or at any ceiling", () => {
    expect(AUTOMATIC_EXECUTION_ENABLED).toBe(false);
    const research = stateAfter();
    for (const mode of ["guided", "assisted", "autopilot"] as RunMode[]) {
      for (const credit_ceiling of [0, 5, 10000]) {
        const action = planRun(PB, run({ mode, credit_ceiling }), research, PB.steps.map((s) => s.id), 0);
        expect(action).toMatchObject({ kind: "execution_locked", step: { id: "research-market" } });
      }
    }
  });
  it("authorizes nothing when the run was started on an older playbook version", () => {
    expect(planRun(PB, run({ mode: "autopilot", credit_ceiling: 100, playbook_version: "1.0.0" }), stateAfter(), [], 0)).toEqual({ kind: "version_mismatch" });
    expect(planRun(PB, run({ playbook_version: PB.version }), stateAfter(), [], 0)).toMatchObject({ kind: "approve" });
  });
  it("still suggests a free step by hand", () => {
    const choosing = stateAfter("m1:run_opportunity_research");
    expect(planRun(PB, run({ mode: "autopilot", credit_ceiling: 5 }), choosing, ["identify-needs"], 99)).toMatchObject({ kind: "work", step: { id: "identify-needs" } });
  });
  it("an approval for one step does not approve another", () => {
    const choosing = stateAfter("m1:run_opportunity_research");
    expect(planRun(PB, run(), choosing, ["research-market"], 0)).toMatchObject({ kind: "approve", step: { id: "identify-needs" } });
  });
  it("autopilot with a full budget still stops at a high-consequence step", () => {
    const before = PB.steps.filter((s) => s.order < step("storefront-content").order).flatMap((s) => s.tracks);
    const action = planRun(PB, run({ mode: "autopilot", credit_ceiling: 10000 }), stateAfter(...before), [], 0);
    expect(action).toMatchObject({ kind: "approve" });
    expect(HIGH).toContain((action as { step: { id: string } }).step.id);
  });
  it("reports all steps done only when nothing is left", () => {
    const all = PB.steps.flatMap((s) => s.tracks);
    expect(planRun(PB, run({ mode: "autopilot" }), stateAfter(...all), ["install-tracking"], 0)).toMatchObject({ kind: "work", step: { id: "install-tracking" } });
  });
});

describe("run spending", () => {
  it("counts only finished generations; failed ones cost nothing", () => {
    expect(runSpend([{ status: "completed", credit_cost: 2 }, { status: "completed", credit_cost: 1 }, { status: "failed", credit_cost: 5 }, { status: "running", credit_cost: 3 }]))
      .toEqual({ spent: 3, failed: 1 });
  });
  it("accepts only whole ceilings from 0 to 10000", () => {
    expect([0, 25, 10000].every(validCeiling)).toBe(true);
    expect([-1, 1.5, 10001, NaN].some(validCeiling)).toBe(false);
  });
});
