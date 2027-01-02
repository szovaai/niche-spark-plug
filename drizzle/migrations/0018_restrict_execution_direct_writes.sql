REVOKE INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER ON public.execution_jobs,public.execution_events FROM authenticated,anon;
REVOKE SELECT ON public.execution_jobs,public.execution_events FROM anon;
REVOKE ALL ON SEQUENCE public.execution_events_id_seq FROM authenticated,anon;
DO $repair$
DECLARE original text; corrected text;
BEGIN
 SELECT pg_get_functiondef('public.execution_job_guard()'::regprocedure) INTO original;
 corrected:=replace(original, 'AND status=''active'') THEN', 'AND (status=''active'' OR (TG_OP=''UPDATE'' AND NEW.status NOT IN (''approved'',''queued'',''processing'',''awaiting_review'',''completed'')))) THEN');
 IF corrected=original THEN RAISE EXCEPTION 'Expected run guard not found'; END IF;
 EXECUTE corrected;
END $repair$;