CREATE FUNCTION public.execution_event_append_only() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN RAISE EXCEPTION 'Assignment history is append-only'; END $$;
REVOKE ALL ON FUNCTION public.execution_event_append_only() FROM public,anon,authenticated;
CREATE TRIGGER execution_event_append_only BEFORE UPDATE ON public.execution_events FOR EACH ROW EXECUTE FUNCTION public.execution_event_append_only();
ALTER POLICY "First party owners read assignments" ON public.execution_jobs USING(user_id=(select auth.uid()) AND (select (auth.jwt()->>'client_id') IS NULL) AND project_id IN (SELECT id FROM public.business_projects WHERE user_id=(select auth.uid())));
ALTER POLICY "First party owners read assignment history" ON public.execution_events USING(user_id=(select auth.uid()) AND (select (auth.jwt()->>'client_id') IS NULL) AND project_id IN (SELECT id FROM public.business_projects WHERE user_id=(select auth.uid())));
CREATE FUNCTION public.execution_run_guard() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF NEW.run_id IS NOT NULL AND NEW.status IN ('approved','queued','processing','awaiting_review','completed') AND NOT EXISTS(SELECT 1 FROM public.playbook_runs WHERE id=NEW.run_id AND user_id=NEW.user_id AND project_id=NEW.project_id AND status='active') THEN RAISE EXCEPTION 'Execution requires an active owned run'; END IF;
 IF NEW.status='approved' THEN NEW.error_info:=NULL; END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.execution_run_guard() FROM public,anon,authenticated;
CREATE TRIGGER execution_run_guard BEFORE UPDATE ON public.execution_jobs FOR EACH ROW EXECUTE FUNCTION public.execution_run_guard();