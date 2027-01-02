export type SpendingLimit = { scope: string; scope_id: string | null; frozen: boolean; daily_credits: number; monthly_credits: number; assignment_credits: number; workflow_credits: number; revision_credits: number; concurrent_assignments: number };
export type FinancialSummary = {
 balance: number; reserved: number; available: number; used_this_month: number; filtered_consumed: number;
 automatic_spending: string; remaining_execution_budget: number; limits: SpendingLimit[];
 outstanding: { id: string; job_id: string; project_id: string; amount: number; status: string; expires_at: string }[];
 recent_activity: { id: string; created_at: string; amount: number; explanation: string; project_id: string | null; category: string }[];
 business_usage: { business: string; consumed: number }[];
};
export function atlasFinancialSummary(s: FinancialSummary) {
 const frozen = s.limits.some(l => l.frozen && l.scope !== 'run');
 return `${s.available} credits available · ${s.reserved} reserved · ${s.used_this_month} used this month. Automatic spending is locked${frozen ? ' and spending is frozen' : ''}.`;
}
