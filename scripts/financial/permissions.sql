-- TRUNCATE bypasses RLS: explicitly revoke inherited browser privileges.
REVOKE ALL ON public.credit_ledger,public.credit_reservations,public.assignment_credit_holds,public.financial_transactions,public.execution_spending_limits,public.execution_tool_prices FROM anon,authenticated;
GRANT SELECT ON public.credit_ledger,public.credit_reservations,public.assignment_credit_holds,public.financial_transactions,public.execution_spending_limits,public.execution_tool_prices TO authenticated;
-- This reporting interface is platform-service only; no ordinary user or agent can call it.
CREATE FUNCTION public.administrative_credit_summary() RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT jsonb_build_object('issued_credits',(SELECT coalesce(sum(delta),0) FROM public.credit_ledger WHERE delta>0),
 'consumed_credits',(SELECT coalesce(sum(-delta),0) FROM public.credit_ledger WHERE delta<0),
 'assignment_outstanding_credits',(SELECT coalesce(sum(amount),0) FROM public.assignment_credit_holds WHERE status IN ('reserved','reconciliation_required')),
 'legacy_outstanding_credits',(SELECT coalesce(sum(amount),0) FROM public.credit_reservations WHERE status='reserved' AND expires_at>now()),
 'provider_expenses','unavailable','subscription_revenue','unavailable','gross_margin','unavailable')
$$;
REVOKE ALL ON FUNCTION public.administrative_credit_summary() FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.administrative_credit_summary() TO service_role;
