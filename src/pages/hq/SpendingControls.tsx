import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useFinancialSummary } from '@/hooks/useFinancialSummary';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Shield, LockKeyhole } from 'lucide-react';
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from '@/components/ui/alert-dialog';
import { toast } from 'sonner';
import type { SpendingLimit } from '@/lib/financial';
const fields = { daily_credits: 'Daily credits', monthly_credits: 'Monthly credits', assignment_credits: 'Credits per assignment', workflow_credits: 'Credits per workflow', revision_credits: 'Credits per revision', concurrent_assignments: 'Concurrent paid assignments' };
export function SpendingControls({ projectId, runId, expanded = false }: { projectId?: string | null; runId?: string; expanded?: boolean }) {
 const summary = useFinancialSummary(projectId);
 const qc = useQueryClient();
 const [confirmation, setConfirmation] = useState<{ scope: 'account' | 'business' | 'run'; scopeId?: string | null; freeze: boolean; limits?: Record<string, number> }>();
 const mutation = useMutation({ mutationFn: async (v: NonNullable<typeof confirmation>) => {
  const r = await supabase.rpc('set_execution_spending_control', { _scope: v.scope, _scope_id: v.scopeId ?? null, _freeze: v.freeze, _limits: v.limits ?? null, _confirm: true });
  if (r.error) throw r.error;
 }, onSuccess: () => { setConfirmation(undefined); qc.invalidateQueries({ queryKey: ['financial-summary'] }); qc.invalidateQueries({ queryKey: ['financial-history'] }); toast.success('Spending controls saved. Paid execution stays locked.'); }, onError: () => toast.error('Could not save spending controls. No change was confirmed.') });
 const scopeLimits = (scope: string) => summary.data?.limits.find(l => l.scope === scope && (scope === 'account' || l.scope_id === (scope === 'run' ? runId : projectId)));
 const controls = (scope: 'account' | 'business' | 'run') => {
  const limit = scopeLimits(scope);
  const scopeId = scope === 'account' ? null : scope === 'run' ? runId : projectId;
  return <div className="rounded-xl border p-4 space-y-3" key={scope}>
   <div className="flex flex-wrap items-center justify-between gap-2"><h4 className="font-medium">{scope === 'account' ? 'All businesses' : scope === 'run' ? 'Selected planning run' : 'Selected business'}</h4><Badge variant={limit?.frozen ? 'destructive' : 'secondary'}>{limit?.frozen ? 'Spending frozen' : 'Paid execution locked'}</Badge></div>
   <Button variant={limit?.frozen ? 'outline' : 'destructive'} className="min-h-11 h-auto whitespace-normal" disabled={mutation.isPending} onClick={() => limit?.frozen ? setConfirmation({ scope, scopeId, freeze: false }) : mutation.mutate({ scope, scopeId, freeze: true })}>{limit?.frozen ? `Confirm resume · ${scope}` : `Freeze spending · ${scope}`}</Button>
   {expanded && <BudgetForm scope={scope} limit={limit} onSave={(limits) => setConfirmation({ scope, scopeId, freeze: limit?.frozen ?? false, limits })} />}
  </div>;
 };
 return <Card data-testid="spending-controls"><CardHeader><CardTitle className="flex items-center gap-2 text-lg"><Shield className="h-5 w-5 text-primary" />Spending safety</CardTitle><p className="text-sm text-muted-foreground">Freeze blocks new chargeable assignments and assignment credit holds. It does not cancel work, erase charges or release uncertain obligations. Free readiness reports remain available.</p></CardHeader>
  <CardContent className="space-y-4">
   <div className="flex items-start gap-2 rounded-lg bg-primary/5 p-3 text-sm"><LockKeyhole className="h-4 w-4 shrink-0 mt-0.5" /><p>Automatic spending is locked. Default execution budgets are 0. Saving limits or resuming does not enable paid tools. Run spending limits do not change a planning run’s status or its locked zero credit ceiling.</p></div>
   {summary.isPending ? <p>Loading spending controls…</p> : summary.isError ? <div><p>Spending controls unavailable.</p><Button variant="outline" onClick={() => summary.refetch()}>Retry spending controls</Button></div> : <div className="grid sm:grid-cols-2 gap-3">{controls('account')}{projectId && controls('business')}{runId && controls('run')}</div>}
   <p className="text-xs text-muted-foreground">Daily/monthly periods reset at midnight UTC. Assignment holds last 10 minutes; expired or uncertain holds remain counted until a trusted no-operation release or verified settlement. Outstanding holds count in every applicable new period. Manual tools retain their existing behavior.</p>
   <Button variant="outline" asChild><Link to={`/credits${projectId ? `?business=${projectId}` : ''}`}>Credits &amp; Usage</Link></Button>
  </CardContent>
  <AlertDialog open={!!confirmation} onOpenChange={(open) => { if (!open && !mutation.isPending) setConfirmation(undefined); }}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>{confirmation?.limits ? 'Confirm spending limits' : 'Confirm spending resume'}</AlertDialogTitle><AlertDialogDescription>Only you can authorize this change. Paid execution remains locked. Existing charges and uncertain holds are unchanged. Scope · {confirmation?.scope}{confirmation?.scopeId ? ` · ${confirmation.scopeId}` : ''}</AlertDialogDescription></AlertDialogHeader>{confirmation?.limits && <dl className="grid grid-cols-2 text-sm gap-2">{Object.entries(confirmation.limits).map(([k,v]) => <div key={k}><dt className="text-muted-foreground">{fields[k as keyof typeof fields]}</dt><dd>{v}</dd></div>)}</dl>}<AlertDialogFooter><AlertDialogCancel disabled={mutation.isPending}>Keep current controls</AlertDialogCancel><AlertDialogAction disabled={mutation.isPending} onClick={(e) => { e.preventDefault(); if (confirmation) mutation.mutate(confirmation); }}>Authorize change</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
 </Card>;
}
function BudgetForm({scope,limit,onSave}:{scope:string;limit?:SpendingLimit;onSave:(v:Record<string,number>)=>void}) {
 return <form key={JSON.stringify(limit)} className="space-y-3" onSubmit={(e)=>{e.preventDefault();const data=new FormData(e.currentTarget);onSave(Object.fromEntries(Object.keys(fields).map(k=>[k,Number(data.get(k))])));}}>
  <details><summary className="cursor-pointer text-sm min-h-11 py-3">Review and set execution limits</summary><div className="grid grid-cols-2 gap-3">{Object.entries(fields).map(([k,label])=><label key={k} className="text-xs space-y-1" htmlFor={`${scope}-${k}`}><span>{label}</span><Input id={`${scope}-${k}`} name={k} type="number" required min={0} max={1000000} step={1} defaultValue={limit?.[k as keyof SpendingLimit] as number ?? 0}/></label>)}</div><Button variant="outline" type="submit" className="mt-3 min-h-11">Review {scope} limits</Button></details>
 </form>;
}
