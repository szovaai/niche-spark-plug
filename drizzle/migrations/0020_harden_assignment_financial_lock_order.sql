CREATE INDEX assignment_holds_tool_price_idx ON public.assignment_credit_holds(tool,pricing_version);
ALTER POLICY "First party pricing reads" ON public.execution_tool_prices USING ((select auth.uid()) IS NOT NULL AND (select (auth.jwt()->>'client_id') IS NULL));
ALTER POLICY "First party owner limit reads" ON public.execution_spending_limits USING (user_id=(select auth.uid()) AND (select (auth.jwt()->>'client_id') IS NULL));
ALTER POLICY "First party owner hold reads" ON public.assignment_credit_holds USING (user_id=(select auth.uid()) AND (select (auth.jwt()->>'client_id') IS NULL) AND project_id IN (SELECT id FROM public.business_projects WHERE user_id=(select auth.uid())));
ALTER POLICY "First party owner financial history" ON public.financial_transactions USING (user_id=(select auth.uid()) AND (select (auth.jwt()->>'client_id') IS NULL));
-- Always acquire the shared owner lock BEFORE the job row lock in approval and service accounting.
DO $repair$
DECLARE original text; corrected text;
BEGIN
 SELECT pg_get_functiondef('public.decide_readiness_assignment(uuid,text,text)'::regprocedure) INTO original;
 corrected:=replace(original,'SELECT * INTO job FROM public.execution_jobs','PERFORM pg_advisory_xact_lock(hashtextextended(auth.uid()::text,0)); SELECT * INTO job FROM public.execution_jobs');
 IF corrected=original THEN RAISE EXCEPTION 'Expected owner approval boundary not found'; END IF;
 EXECUTE corrected;
END $repair$;
