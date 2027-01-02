import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import type { FinancialSummary } from '@/lib/financial';
export function useFinancialSummary(projectId?: string | null, from?: string, to?: string) {
 const { user } = useAuth();
 return useQuery({ queryKey: ['financial-summary', user?.id, projectId ?? null, from, to], enabled: !!user,
  queryFn: async () => {
   const r = await supabase.rpc('financial_summary', { _project_id: projectId ?? null, ...(from ? { _from: from } : {}), ...(to ? { _to: to } : {}) });
   if (r.error) throw r.error;
   return r.data as unknown as FinancialSummary;
  },
 });
}
