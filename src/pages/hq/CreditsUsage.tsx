import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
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
import { FinancialHistory } from './FinancialHistory';
import { SpendingControls } from './SpendingControls';
export default function CreditsUsage() {
 const { user, loading } = useAuth(); const navigate = useNavigate(); const [params,setParams] = useSearchParams();
 const business=params.get('business'); const from=params.get('from')??'';const to=params.get('to')??'';
 useEffect(()=>{if(!loading&&!user)navigate('/auth?next=/credits');},[loading,user,navigate]);
 const summary=useFinancialSummary(business,from?`${from}T00:00:00Z`:undefined,to?`${to}T23:59:59.999Z`:undefined);
 const businesses=useQuery({queryKey:['financial-businesses',user?.id],enabled:!!user,queryFn:async()=>{const rows=[];let offset=0;while(true){const r=await supabase.from('business_projects').select('id,project_name').eq('user_id',user!.id).order('id').range(offset,offset+99);if(r.error)throw r.error;if(!r.data.length)break;rows.push(...r.data);offset+=r.data.length;}return rows;}});
 const set=(k:string,v:string)=>setParams(p=>{v?p.set(k,v):p.delete(k);for(const key of ['activityTime','activityId','holdsTime','holdsId','run'])p.delete(key);return p;});
 const run=params.get('run');
 const runs=useQuery({queryKey:['financial-runs',user?.id,business],enabled:!!user&&!!business,queryFn:async()=>{const rows=[];let offset=0;while(true){const r=await supabase.from('playbook_runs').select('id,status,created_at').eq('user_id',user!.id).eq('project_id',business!).order('id').range(offset,offset+99);if(r.error)throw r.error;if(!r.data.length)break;rows.push(...r.data);offset+=r.data.length;}return rows;}});
 const selectedRun=runs.data?.find(r=>r.id===run);
 const s=summary.data;
 return <DashboardLayout title="Credits & Usage"><div className="max-w-6xl mx-auto p-4 md:p-8 space-y-6" data-testid="credits-usage">
  <div><p className="text-xs uppercase tracking-widest text-primary mb-2">Your financial control center</p><h2 className="text-3xl font-bold">Credits &amp; Usage</h2><p className="text-muted-foreground mt-2">One credit balance. Clear obligations. No automatic spending.</p></div>
  <div className="grid sm:grid-cols-3 gap-3"><Select value={business??'all'} onValueChange={v=>set('business',v==='all'?'':v)}><SelectTrigger aria-label="Usage business"><SelectValue placeholder="All businesses"/></SelectTrigger><SelectContent><SelectItem value="all">All businesses</SelectItem>{businesses.data?.map(b=><SelectItem value={b.id} key={b.id}>{b.project_name}</SelectItem>)}</SelectContent></Select><label className="text-xs">From · UTC<Input aria-label="Usage from date" type="date" value={from} onChange={e=>set('from',e.target.value)}/></label><label className="text-xs">To · UTC<Input aria-label="Usage to date" type="date" value={to} onChange={e=>set('to',e.target.value)}/></label></div>
  {summary.isPending&&<p>Loading financial information…</p>}{summary.isError&&<Card><CardContent className="p-6"><p>Financial information is unavailable. Check the dates and selected business.</p><Button onClick={()=>summary.refetch()} variant="outline">Retry financial information</Button></CardContent></Card>}
  {s&&<>
   <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">{[['Available · account',s.available],['Reserved · account',s.reserved],['Used this month · account',s.used_this_month],['Enabled execution budget',s.remaining_execution_budget]].map(([label,n])=><Card key={String(label)}><CardContent className="p-4"><p className="text-xs text-muted-foreground">{label}</p><p className="text-3xl font-semibold mt-2">{n}</p><p className="text-xs text-muted-foreground">credits</p></CardContent></Card>)}</div>
   <Card data-testid="atlas-financial-summary"><CardHeader><CardTitle className="text-base">Atlas · verified account records</CardTitle></CardHeader><CardContent><p className="text-sm">{atlasFinancialSummary(s)}</p><p className="text-xs text-muted-foreground mt-2">Read-only summary, no AI call. Atlas cannot change limits, purchase credits, release holds or override a freeze.</p></CardContent></Card>
   <div className="grid lg:grid-cols-2 gap-4"><Card><CardHeader><CardTitle className="text-lg">Credit usage by business</CardTitle></CardHeader><CardContent className="space-y-3"><p className="text-xs text-muted-foreground">Selected period: {s.filtered_consumed} credits consumed. Unattributed legacy records are labeled, not guessed.</p>{s.business_usage.length?s.business_usage.map((b)=><div className="flex justify-between gap-3 border-b py-2 text-sm" key={b.business}><span>{b.business}</span><span className="font-medium">{b.consumed}</span></div>):<p className="text-sm text-muted-foreground">No credit consumption recorded for this period.</p>}<p className="text-xs text-muted-foreground">Department breakdown is unavailable until charge attribution is reliable.</p></CardContent></Card>
   <FinancialHistory key={`holds-${business}`} kind="holds" business={business} from="" to=""/></div>
   <FinancialHistory key={`activity-${business}-${from}-${to}`} kind="activity" business={business} from={from} to={to}/>

  </>}
  {business&&<div className="space-y-2"><label className="text-sm font-medium" id="run-filter-label">Planning run controls</label><Select value={selectedRun?.id??'none'} onValueChange={v=>setParams(p=>{v==='none'?p.delete('run'):p.set('run',v);return p;})}><SelectTrigger aria-labelledby="run-filter-label"><SelectValue placeholder="Select a planning run"/></SelectTrigger><SelectContent><SelectItem value="none">No run selected</SelectItem>{runs.data?.map(r=><SelectItem key={r.id} value={r.id}>{r.status} · {new Date(r.created_at).toLocaleDateString()} · {r.id.slice(0,8)}</SelectItem>)}</SelectContent></Select>{runs.isError&&<p className="text-sm text-muted-foreground">Planning runs could not be loaded.</p>}{runs.data?.length===0&&<p className="text-sm text-muted-foreground">No planning runs for this business.</p>}{run&&runs.isSuccess&&!selectedRun&&<p className="text-sm text-muted-foreground">That run is unavailable for the selected business.</p>}</div>}
  <SpendingControls key={`${business}-${selectedRun?.id}`} projectId={business} runId={selectedRun?.id} expanded/>
 </div></DashboardLayout>;
}
