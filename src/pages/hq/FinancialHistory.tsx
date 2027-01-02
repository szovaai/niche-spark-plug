import { useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

type Cursor = { time: string; id: string };
type HistoryRow = { id: string; created_at: string; amount: number; explanation?: string; category?: string; project_id: string | null; job_id?: string | null; expires_at?: string; status?: string };
type HistoryPage = { rows: HistoryRow[]; has_more: boolean; next_cursor: Cursor | null };

// Each filtered instance owns a fixed upper bound so new activity cannot shift older pages.
export function FinancialHistory({ kind, business, from, to }: { kind: 'activity' | 'holds'; business: string | null; from: string; to: string }) {
 const { user } = useAuth();
 const [params, setParams] = useSearchParams();
 const [snapshot, setSnapshot] = useState(() => new Date().toISOString());
 const prefix = kind === 'activity' ? 'activity' : 'holds';
 const time = params.get(`${prefix}Time`); const id = params.get(`${prefix}Id`);
 const cursor = time && id ? { time, id } : null;
 const query = useQuery({ queryKey: ['financial-history', user?.id, kind, business, from, to, snapshot, cursor], enabled: !!user, queryFn: async () => {
  const r = await supabase.rpc('financial_history_page', { _kind: kind, _project_id: business, _from: from ? `${from}T00:00:00Z` : undefined, _to: to ? `${to}T23:59:59.999Z` : snapshot, _before_time: cursor?.time ?? null, _before_id: cursor?.id ?? null, _page_size: 20 });
  if (r.error) throw r.error;
  return r.data as unknown as HistoryPage;
 }});
 const updateCursor = (next: Cursor | null) => setParams(p => { if (next) { p.set(`${prefix}Time`, next.time); p.set(`${prefix}Id`, next.id); } else { p.delete(`${prefix}Time`); p.delete(`${prefix}Id`); } return p; });
 const isHolds = kind === 'holds';
 return <Card data-testid={`financial-${kind}`}><CardHeader><CardTitle className="text-lg">{isHolds ? 'Outstanding obligations' : 'Recent credit activity'}</CardTitle><p className="text-xs text-muted-foreground">{isHolds ? 'Current assignment holds, independent of date filters. Expiry is not a refund.' : '20 records per page in the selected period. Charges, holds and control changes are distinct.'}</p></CardHeader><CardContent className="space-y-3">
  <div aria-live="polite">{query.isPending && <p className="text-sm">Loading {isHolds ? 'obligations' : 'credit activity'}…</p>}{query.isError && <div><p className="text-sm">Could not load this page. Your financial records have not changed.</p><Button variant="outline" onClick={() => query.refetch()}>Retry {isHolds ? 'obligations' : 'credit activity'}</Button></div>}</div>
  {query.data && <>
   {query.data.rows.length ? query.data.rows.map(a => <div key={a.id} className="rounded-xl border p-3 flex flex-wrap justify-between gap-3"><div className="min-w-0 flex-1"><Badge variant="outline" className="mb-2">{(isHolds ? a.status : a.category)?.replace(/_/g, ' ')}</Badge><p className="text-sm break-words">{isHolds ? `${a.amount} credits held` : a.explanation}</p><p className="text-xs text-muted-foreground mt-1">{new Date(a.created_at).toLocaleString()}</p>
    {a.project_id && a.job_id && a.category !== 'legacy manual generation' && <Link className="text-sm text-primary underline break-words" to={`/hq?business=${a.project_id}&assignment=${a.job_id}#production`}>Review assignment</Link>}
    {isHolds && <p className="text-xs text-muted-foreground mt-2">Expiry · {new Date(a.expires_at!).toLocaleString()}. Uncertain outcomes require evidence. Resolution remains locked.</p>}
   </div>{!isHolds && <span className="font-semibold">{a.amount} credits</span>}</div>) : <p className="text-sm text-muted-foreground">{cursor ? 'No more records on this page.' : isHolds ? 'No assignment credits currently held. Account reserved totals also include active legacy manual tasks.' : 'No financial activity in this period.'}</p>}
   <nav aria-label={isHolds ? 'Obligation pages' : 'Credit activity pages'} className="flex flex-wrap gap-2 pt-2">
    <Button variant="outline" className="min-h-11" onClick={() => { setSnapshot(new Date().toISOString()); updateCursor(null); }}>Latest {isHolds ? 'obligations' : 'activity'}</Button>
    <Button variant="outline" className="min-h-11" disabled={!query.data.has_more || !query.data.next_cursor} onClick={() => updateCursor(query.data!.next_cursor)}>Older {isHolds ? 'obligations' : 'activity'}</Button>
   </nav>
  </>}
  {isHolds && <p className="text-xs text-muted-foreground">Provider expenses, revenue and refunds are unavailable. No estimates are presented as verified costs.</p>}
 </CardContent></Card>;
}
