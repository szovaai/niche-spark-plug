-- Financial attribution survives workspace deletion: immutable IDs are validated by RPCs,
-- not cascading FKs. Never silently delete financial history with a business or assignment.
ALTER TABLE public.assignment_credit_holds DROP CONSTRAINT assignment_credit_holds_project_id_fkey;
ALTER TABLE public.assignment_credit_holds DROP CONSTRAINT assignment_credit_holds_job_id_fkey;
ALTER TABLE public.assignment_credit_holds DROP CONSTRAINT assignment_credit_holds_run_id_fkey;
ALTER TABLE public.financial_transactions DROP CONSTRAINT financial_transactions_project_id_fkey;
ALTER TABLE public.financial_transactions DROP CONSTRAINT financial_transactions_job_id_fkey;
ALTER TABLE public.financial_transactions DROP CONSTRAINT financial_transactions_run_id_fkey;
ALTER TABLE public.execution_provider_costs DROP CONSTRAINT execution_provider_costs_job_id_fkey;
CREATE FUNCTION public.prevent_obligation_deletion() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF EXISTS(SELECT 1 FROM public.assignment_credit_holds WHERE project_id=OLD.id AND amount>0 AND status IN ('reserved','reconciliation_required')) THEN RAISE EXCEPTION 'Resolve outstanding financial obligations before deleting this business'; END IF;
 RETURN OLD;
END $$;
REVOKE ALL ON FUNCTION public.prevent_obligation_deletion() FROM public,anon,authenticated;
CREATE TRIGGER protect_financial_obligations BEFORE DELETE ON public.business_projects FOR EACH ROW EXECUTE FUNCTION public.prevent_obligation_deletion();
COMMENT ON COLUMN public.financial_transactions.project_id IS 'Immutable business attribution; survives deletion. Validated in trusted financial RPCs.';
COMMENT ON COLUMN public.assignment_credit_holds.job_id IS 'Immutable assignment attribution; validated in trusted financial RPCs. Paid obligations block business deletion.';
