import { useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useFinancialSummary } from '@/hooks/useFinancialSummary';
import { atlasFinancialSummary } from '@/lib/financial';
import { DashboardLayout } from '@/components/DashboardLayout';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { SpendingControls } from './SpendingControls';
export default function CreditsUsage() {
 const { user, loading } = useAuth(); const navigate = useNavigate(); const [params,setParams] = useSearchParams();
 const business=params.get('business'); const from=params.get('from')??'';const to=params.get('to')??'';
 useEffect(()=>{if(!loading&&!user)navigate('/auth?next=/credits');},[loading,user,navigate]);
 const summary=useFinancialSummary(business,from?`${from}T00:00:00Z`:undefined,to?`${to}T23:59:59.999Z`:undefined);
 const businesses=useQuery({queryKey:['financial-businesses',user?.id],enabled:!!user,queryFn:async()=>{const rows=[];let offset=0;while(true){const r=await supabase.from('business_projects').select('id,project_name').eq('user_id',user!.id).order('id').range(offset,offset+99);if(r.error)throw r.error;if(!r.data.length)break;rows.push(...r.data);offset+=r.data.length;}return rows;}});
 const set=(k:string,v:string)=>setParams(p=>{v?p.set(k,v):p.delete(k);return p;});
 const s=summary.data;
 return <DashboardLayout title="Credits & Usage"><div className="max-w-6xl mx-auto p-4 md:p-8 space-y-6" data-testid="credits-usage">
  <div><p className="text-xs uppercase tracking-widest text-primary mb-2">Your financial control center</p><h2 className="text-3xl font-bold">Credits &amp; Usage</h2><p className="text-muted-foreground mt-2">One credit balance. Clear obligations. No automatic spending.</p></div>
  <div className="grid sm:grid-cols-3 gap-3"><Select value={business??'all'} onValueChange={v=>set('business',v==='all'?'':v)}><SelectTrigger aria-label="Usage business"><SelectValue placeholder="All businesses"/></SelectTrigger><SelectContent><SelectItem value="all">All businesses</SelectItem>{businesses.data?.map(b=><SelectItem value={b.id} key={b.id}>{b.project_name}</SelectItem>)}</SelectContent></Select><label className="text-xs">From · UTC<Input aria-label="Usage from date" type="date" value={from} onChange={e=>set('from',e.target.value)}/></label><label className="text-xs">To · UTC<Input aria-label="Usage to date" type="date" value={to} onChange={e=>set('to',e.target.value)}/></label></div>
  {summary.isPending&&<p>Loading financial information…</p>}{summary.isError&&<Card><CardContent className="p-6"><p>Financial information is unavailable. Check the dates and selected business.</p><Button onClick={()=>summary.refetch()} variant="outline">Retry financial information</Button></CardContent></Card>}
  {s&&<>
   <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">{[['Available · account',s.available],['Reserved · account',s.reserved],['Used this month · account',s.used_this_month],['Enabled execution budget',s.remaining_execution_budget]].map(([label,n])=><Card key={String(label)}><CardContent className="p-4"><p className="text-xs text-muted-foreground">{label}</p><p className="text-3xl font-semibold mt-2">{n}</p><p className="text-xs text-muted-foreground">credits</p></CardContent></Card>)}</div>
   <Card data-testid="atlas-financial-summary"><CardHeader><CardTitle className="text-base">Atlas · verified account records</CardTitle></CardHeader><CardContent><p className="text-sm">{atlasFinancialSummary(s)}</p><p className="text-xs text-muted-foreground mt-2">Read-only summary, no AI call. Atlas cannot change limits, purchase credits, release holds or override a freeze.</p></CardContent></Card>
   <div className="grid lg:grid-cols-2 gap-4"><Card><CardHeader><CardTitle className="text-lg">Credit usage by business</CardTitle></CardHeader><CardContent className="space-y-3"><p className="text-xs text-muted-foreground">Selected period: {s.filtered_consumed} credits consumed. Unattributed legacy records are labeled, not guessed.</p>{s.business_usage.length?s.business_usage.map((b)=><div className="flex justify-between gap-3 border-b py-2 text-sm" key={b.business}><span>{b.business}</span><span className="font-medium">{b.consumed}</span></div>):<p className="text-sm text-muted-foreground">No credit consumption recorded for this period.</p>}<p className="text-xs text-muted-foreground">Department breakdown is unavailable until charge attribution is reliable.</p></CardContent></Card>
   <Card><CardHeader><CardTitle className="text-lg">Outstanding obligations</CardTitle></CardHeader><CardContent className="space-y-3">{s.outstanding.length?s.outstanding.map(h=><div key={h.id} className="rounded-lg border p-3 text-sm space-y-2"><Badge variant="secondary">{h.status.replace(/_/g,' ')}</Badge><p>{h.amount} credits held</p><Link className="text-primary underline break-all" to={`/hq?business=${h.project_id}&assignment=${h.job_id}#production`}>Review assignment</Link><p className="text-xs text-muted-foreground">Expiry: {new Date(h.expires_at).toLocaleString()}. Expiry is not a refund. Uncertain outcomes require evidence; resolution is locked.</p></div>):<p className="text-sm text-muted-foreground">No assignment credits currently held. Account reserved totals also include active legacy manual tasks.</p>}<p className="text-xs text-muted-foreground">Latest 25 assignment holds. Provider expenses, revenue and refunds are unavailable; no estimates are presented as verified costs.</p></CardContent></Card></div>
   <Card><CardHeader><CardTitle className="text-lg">Recent credit activity</CardTitle><p className="text-xs text-muted-foreground">Latest 50 records in your selected period. Charges, holds and control changes are distinct.</p></CardHeader><CardContent className="space-y-3">{s.recent_activity.length?s.recent_activity.map(a=><div key={a.id} className="rounded-xl border p-3 flex flex-wrap justify-between gap-3"><div className="min-w-0 flex-1"><Badge variant="outline" className="mb-2">{a.category}</Badge><p className="text-sm break-words">{a.explanation}</p><p className="text-xs text-muted-foreground mt-1">{new Date(a.created_at).toLocaleString()}</p></div><span className="font-semibold">{a.amount} credits</span></div>):<p className="text-sm text-muted-foreground">No financial activity in this period.</p>}</CardContent></Card>
  </>}
  <SpendingControls projectId={business} expanded/>
 </div></DashboardLayout>;
}
