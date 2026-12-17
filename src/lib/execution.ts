// Playbook execution engine rules (Empire AI 4.0, Phase 3).
// Pure module shared by the Playbook page and the agent tools. A run stores only its
// mode, state and spending ceiling; step progress still comes from mission records.
import { nextStep, type Playbook, type PlaybookStep, type StepState } from "./playbooks";

export type RunMode = "guided" | "assisted" | "autopilot";
export type RunStatus = "active" | "paused" | "cancelled" | "completed";

export const RUN_MODES: { id: RunMode; label: string; description: string }[] = [
  { id: "guided", label: "Guided", description: "You approve every step before it starts." },
  { id: "assisted", label: "Assisted", description: "Research and drafting steps go ahead; you approve each decision." },
  { id: "autopilot", label: "Autopilot", description: "Runs ahead within your spending ceiling; publishing, payments, emails, tracking and data sharing still wait for you." },
];

export interface PlaybookRun {
  id: string;
  mode: RunMode;
  status: RunStatus;
  credit_ceiling: number;
}

/** Whether the owner must approve a step before it starts. No mode skips a high-consequence step. */
export function needsApproval(step: PlaybookStep, mode: RunMode): boolean {
  if (step.approval.high_consequence) return true;
  if (mode === "guided") return true;
  if (mode === "assisted") return step.approval.level === "owner_required";
  return false;
}

const TRANSITIONS: Record<RunStatus, RunStatus[]> = {
  active: ["paused", "cancelled", "completed"],
  paused: ["active", "cancelled"],
  cancelled: [],
  completed: [],
};
export const canTransition = (from: RunStatus, to: RunStatus) => TRANSITIONS[from].includes(to);

export type RunAction =
  | { kind: "paused" | "cancelled" | "completed" | "all_steps_done" }
  /** The owner must approve this step before anyone works on it. */
  | { kind: "approve"; step: PlaybookStep }
  /** The step would spend credits and the run's ceiling is used up. */
  | { kind: "ceiling"; step: PlaybookStep; spent: number; ceiling: number }
  | { kind: "work"; step: PlaybookStep };

/** The single thing a run is waiting on right now. */
export function planRun(
  pb: Playbook,
  run: PlaybookRun,
  state: Record<string, StepState>,
  approvedStepIds: string[],
  spentCredits: number,
): RunAction {
  if (run.status !== "active") return { kind: run.status };
  const step = nextStep(pb, state);
  if (!step) return { kind: "all_steps_done" };
  if (needsApproval(step, run.mode) && !approvedStepIds.includes(step.id)) return { kind: "approve", step };
  const spent = Number.isFinite(spentCredits) && spentCredits > 0 ? spentCredits : 0;
  if (step.budget.spends_credits && spent >= run.credit_ceiling) return { kind: "ceiling", step, spent, ceiling: run.credit_ceiling };
  return { kind: "work", step };
}

/** Credits charged for finished generations since the run started. Failed generations cost nothing. */
export function runSpend(tasks: { status: string; credit_cost: number | null }[]) {
  const spent = tasks.filter((t) => t.status === "completed").reduce((sum, t) => sum + (t.credit_cost ?? 0), 0);
  return { spent, failed: tasks.filter((t) => t.status === "failed").length };
}

export const MAX_CREDIT_CEILING = 10000;
export const validCeiling = (n: number) => Number.isInteger(n) && n >= 0 && n <= MAX_CREDIT_CEILING;
