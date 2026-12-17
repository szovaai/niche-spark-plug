DROP POLICY "agent access owner read" ON public.agent_business_access;
DROP POLICY "agent access owner insert" ON public.agent_business_access;
DROP POLICY "agent access owner update" ON public.agent_business_access;
DROP POLICY "agent access owner delete" ON public.agent_business_access;

CREATE POLICY "agent access owner read" ON public.agent_business_access
  FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "agent access owner insert" ON public.agent_business_access
  FOR INSERT TO authenticated WITH CHECK (
    (select auth.uid()) = user_id
    AND ((select auth.jwt()) ->> 'client_id') IS NULL
    AND project_id IN (SELECT p.id FROM public.business_projects p WHERE p.user_id = (select auth.uid()))
  );
CREATE POLICY "agent access owner update" ON public.agent_business_access
  FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id AND ((select auth.jwt()) ->> 'client_id') IS NULL)
  WITH CHECK (
    (select auth.uid()) = user_id
    AND ((select auth.jwt()) ->> 'client_id') IS NULL
    AND project_id IN (SELECT p.id FROM public.business_projects p WHERE p.user_id = (select auth.uid()))
  );
CREATE POLICY "agent access owner delete" ON public.agent_business_access
  FOR DELETE TO authenticated
  USING ((select auth.uid()) = user_id AND ((select auth.jwt()) ->> 'client_id') IS NULL);