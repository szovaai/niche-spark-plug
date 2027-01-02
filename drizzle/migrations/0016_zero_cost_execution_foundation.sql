CREATE TABLE public.execution_jobs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), project_id uuid NOT NULL REFERENCES public.business_projects(id) ON DELETE CASCADE,
 user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE, run_id uuid REFERENCES public.playbook_runs(id),
 playbook_id text NOT NULL DEFAULT 'business-blueprint-readiness', playbook_version text NOT NULL DEFAULT '1.0.0', step_id text NOT NULL DEFAULT 'review-blueprint',
 title text NOT NULL DEFAULT 'Business Blueprint Readiness Report', department text NOT NULL DEFAULT 'Strategy', assigned_role text NOT NULL DEFAULT 'Product Strategist',
 tool text NOT NULL DEFAULT 'blueprint_readiness_v1', input_json jsonb NOT NULL, input_version text NOT NULL,
 expected_outputs jsonb NOT NULL DEFAULT '["Saved readiness report", "Missing business decisions", "Recommended next steps"]',
 priority integer NOT NULL DEFAULT 0, dependencies uuid[] NOT NULL DEFAULT '{}', approval_required boolean NOT NULL DEFAULT true,
 estimated_credits integer NOT NULL DEFAULT 0 CHECK(estimated_credits=0), reserved_credits integer NOT NULL DEFAULT 0 CHECK(reserved_credits=0),
 actual_credits integer NOT NULL DEFAULT 0 CHECK(actual_credits=0), status text NOT NULL DEFAULT 'awaiting_approval',
 retry_count integer NOT NULL DEFAULT 0, max_retries integer NOT NULL DEFAULT 0, idempotency_key uuid NOT NULL,
 approved_input_version text, approved_at timestamptz, output_json jsonb, quality_status text NOT NULL DEFAULT 'pending', error_info jsonb,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), started_at timestamptz, completed_at timestamptz,
 UNIQUE(user_id,idempotency_key), UNIQUE(project_id,tool,input_version),
 CHECK(status IN ('draft','awaiting_approval','approved','queued','processing','awaiting_review','revision_required','completed','failed','paused','cancelled','execution_locked','reconciliation_required'))
);
GRANT SELECT ON public.execution_jobs TO authenticated;
GRANT ALL ON public.execution_jobs TO service_role;
ALTER TABLE public.execution_jobs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "First party owners read assignments" ON public.execution_jobs FOR SELECT TO authenticated
 USING(user_id=(select auth.uid()) AND (select auth.jwt()->>'client_id') IS NULL AND project_id IN (SELECT id FROM public.business_projects WHERE user_id=(select auth.uid())));
CREATE INDEX execution_jobs_owner_updated_idx ON public.execution_jobs(user_id,updated_at DESC,id);
CREATE INDEX execution_jobs_business_idx ON public.execution_jobs(project_id,created_at DESC,id);
CREATE INDEX execution_jobs_run_idx ON public.execution_jobs(run_id);
CREATE TABLE public.execution_events (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, job_id uuid NOT NULL REFERENCES public.execution_jobs(id) ON DELETE CASCADE,
 project_id uuid NOT NULL REFERENCES public.business_projects(id) ON DELETE CASCADE, user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 action text NOT NULL, details jsonb NOT NULL DEFAULT '{}', created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.execution_events TO authenticated;
GRANT ALL ON public.execution_events TO service_role;
GRANT USAGE,SELECT ON SEQUENCE public.execution_events_id_seq TO service_role;
ALTER TABLE public.execution_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "First party owners read assignment history" ON public.execution_events FOR SELECT TO authenticated
 USING(user_id=(select auth.uid()) AND (select auth.jwt()->>'client_id') IS NULL AND project_id IN (SELECT id FROM public.business_projects WHERE user_id=(select auth.uid())));
CREATE INDEX execution_events_job_idx ON public.execution_events(job_id,id DESC);
CREATE INDEX execution_events_business_idx ON public.execution_events(project_id,created_at DESC);
CREATE INDEX execution_events_user_idx ON public.execution_events(user_id);

CREATE FUNCTION public.execution_transition_allowed(_from text,_to text) RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path=public AS $$
 SELECT CASE _from
 WHEN 'draft' THEN _to IN ('awaiting_approval','cancelled','execution_locked')
 WHEN 'awaiting_approval' THEN _to IN ('approved','revision_required','paused','cancelled','execution_locked')
 WHEN 'approved' THEN _to IN ('queued','revision_required','paused','cancelled','execution_locked')
 WHEN 'queued' THEN _to IN ('processing','revision_required','paused','cancelled','execution_locked')
 WHEN 'processing' THEN _to IN ('awaiting_review','failed','reconciliation_required')
 WHEN 'awaiting_review' THEN _to IN ('completed','revision_required','failed')
 WHEN 'revision_required' THEN _to IN ('awaiting_approval','paused','cancelled')
 WHEN 'failed' THEN _to IN ('awaiting_approval','cancelled','reconciliation_required')
 WHEN 'paused' THEN _to IN ('awaiting_approval','cancelled')
 WHEN 'execution_locked' THEN _to='cancelled'
 WHEN 'reconciliation_required' THEN _to='cancelled'
 ELSE false END
$$;
REVOKE ALL ON FUNCTION public.execution_transition_allowed(text,text) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.execution_transition_allowed(text,text) TO authenticated,service_role;

CREATE FUNCTION public.readiness_source(_project_id uuid,_user_id uuid) RETURNS jsonb LANGUAGE sql STABLE SET search_path=public AS $$
 SELECT jsonb_build_object('business_id',p.id,'business_name',p.project_name,'blueprint_id',b.id,'blueprint_updated_at',b.updated_at,
 'facts',jsonb_build_object('niche',b.niche,'target_audience',b.target_audience,'customer_problem',b.customer_problem,'desired_outcome',b.desired_outcome,'product_concept',b.product_concept,'product_promise',b.product_promise,'offer_summary',b.offer_summary,'price',b.price))
 FROM public.business_projects p LEFT JOIN LATERAL (SELECT * FROM public.business_blueprints WHERE project_id=p.id AND user_id=_user_id ORDER BY updated_at DESC,id LIMIT 1) b ON true
 WHERE p.id=_project_id AND p.user_id=_user_id
$$;
REVOKE ALL ON FUNCTION public.readiness_source(uuid,uuid) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.readiness_source(uuid,uuid) TO service_role;

CREATE FUNCTION public.build_readiness_report(_source jsonb) RETURNS jsonb LANGUAGE plpgsql IMMUTABLE SET search_path=public AS $$
DECLARE checks jsonb; missing jsonb; steps jsonb;
BEGIN
 SELECT jsonb_agg(jsonb_build_object('key',k,'label',label,'present',CASE WHEN k='price' THEN coalesce((_source->'facts'->>k)::numeric>=0,false) ELSE coalesce(length(trim(_source->'facts'->>k))>0,false) END) ORDER BY ord) INTO checks
 FROM (VALUES ('niche','Niche',1),('target_audience','Target audience',2),('customer_problem','Customer problem',3),('desired_outcome','Desired outcome',4),('product_concept','Product concept',5),('product_promise','Product promise',6),('offer_summary','Offer summary',7),('price','Product price',8)) AS required(k,label,ord);
 SELECT coalesce(jsonb_agg(c->>'label'),'[]'::jsonb) INTO missing FROM jsonb_array_elements(checks) c WHERE NOT (c->>'present')::boolean;
 SELECT coalesce(jsonb_agg(DISTINCT jsonb_build_object('step_id',CASE WHEN c->>'key'='target_audience' THEN 'define-audience' WHEN c->>'key' IN ('product_concept','product_promise') THEN 'design-product' WHEN c->>'key' IN ('offer_summary','price') THEN 'pricing-offer' ELSE 'create-blueprint' END,'action','Define '||lower(c->>'label')||' in your business blueprint.')),'[]'::jsonb) INTO steps FROM jsonb_array_elements(checks) c WHERE NOT (c->>'present')::boolean;
 RETURN jsonb_build_object('schema_version','1.0.0','business_id',_source->>'business_id','business_name',_source->>'business_name','source',_source,'checks',checks,'missing_information',missing,'next_steps',steps,'limitations','Checks saved business decisions only. Does not verify market demand, accuracy, profitability or product quality.','evidence_classification','Saved business information','ready_to_plan_product',jsonb_array_length(missing)=0);
END $$;
REVOKE ALL ON FUNCTION public.build_readiness_report(jsonb) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.build_readiness_report(jsonb) TO service_role;

CREATE FUNCTION public.execution_job_guard() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF NEW.tool<>'blueprint_readiness_v1' OR NEW.playbook_id<>'business-blueprint-readiness' OR NEW.playbook_version<>'1.0.0' OR NEW.step_id<>'review-blueprint' OR NEW.department<>'Strategy' OR NEW.assigned_role<>'Product Strategist' OR NOT NEW.approval_required OR cardinality(NEW.dependencies)<>0 OR NEW.retry_count<>0 OR NEW.max_retries<>0 THEN RAISE EXCEPTION 'Unsupported execution contract; paid and asynchronous tools remain locked'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.business_projects WHERE id=NEW.project_id AND user_id=NEW.user_id) THEN RAISE EXCEPTION 'Business owner required'; END IF;
 IF NEW.run_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.playbook_runs WHERE id=NEW.run_id AND project_id=NEW.project_id AND user_id=NEW.user_id AND status='active') THEN RAISE EXCEPTION 'Active owned run required'; END IF;
 IF TG_OP='INSERT' THEN
  IF NEW.status<>'awaiting_approval' OR NEW.output_json IS NOT NULL OR NEW.approved_at IS NOT NULL OR NEW.approved_input_version IS NOT NULL THEN RAISE EXCEPTION 'Assignments start awaiting approval'; END IF;
 ELSE
  IF OLD.status IN ('completed','cancelled') THEN RAISE EXCEPTION 'Finished assignments are immutable'; END IF;
  IF (NEW.id,NEW.project_id,NEW.user_id,NEW.run_id,NEW.tool,NEW.playbook_id,NEW.playbook_version,NEW.step_id,NEW.idempotency_key,NEW.created_at) IS DISTINCT FROM (OLD.id,OLD.project_id,OLD.user_id,OLD.run_id,OLD.tool,OLD.playbook_id,OLD.playbook_version,OLD.step_id,OLD.idempotency_key,OLD.created_at) THEN RAISE EXCEPTION 'Assignment identity is immutable'; END IF;
  IF NEW.status<>OLD.status AND NOT public.execution_transition_allowed(OLD.status,NEW.status) THEN RAISE EXCEPTION 'Invalid assignment transition'; END IF;
  IF (NEW.input_json,NEW.input_version,NEW.expected_outputs,NEW.priority) IS DISTINCT FROM (OLD.input_json,OLD.input_version,OLD.expected_outputs,OLD.priority) THEN
   IF NEW.status<>'awaiting_approval' THEN RAISE EXCEPTION 'Changed input requires fresh approval'; END IF;
   NEW.approved_at:=NULL; NEW.approved_input_version:=NULL;
  END IF;
 END IF;
 IF NEW.input_version IS DISTINCT FROM md5(NEW.input_json::text) THEN RAISE EXCEPTION 'Input version mismatch'; END IF;
 IF NEW.status IN ('approved','queued','processing','awaiting_review','completed') AND (NEW.approved_at IS NULL OR NEW.approved_input_version IS DISTINCT FROM NEW.input_version) THEN RAISE EXCEPTION 'Exact input approval required'; END IF;
 IF NEW.status='completed' THEN
  IF NEW.quality_status<>'verified' OR NEW.output_json IS NULL OR NEW.output_json IS DISTINCT FROM public.build_readiness_report(NEW.input_json) THEN RAISE EXCEPTION 'Completion requires verified saved output'; END IF;
  NEW.completed_at:=now();
 END IF;
 NEW.updated_at:=now(); RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.execution_job_guard() FROM public,anon,authenticated;
CREATE TRIGGER execution_job_guard BEFORE INSERT OR UPDATE ON public.execution_jobs FOR EACH ROW EXECUTE FUNCTION public.execution_job_guard();
CREATE FUNCTION public.execution_job_event() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 INSERT INTO public.execution_events(job_id,project_id,user_id,action,details) VALUES(NEW.id,NEW.project_id,NEW.user_id,CASE WHEN TG_OP='INSERT' THEN 'assignment_created' ELSE 'status_'||NEW.status END,jsonb_build_object('from',CASE WHEN TG_OP='UPDATE' THEN OLD.status ELSE NULL END,'to',NEW.status,'tool',NEW.tool,'input_version',NEW.input_version,'approved_input_version',NEW.approved_input_version,'credits_reserved',NEW.reserved_credits,'credits_charged',NEW.actual_credits,'permissions_checked','First-party business owner; zero-cost registered tool','error',NEW.error_info,'output_saved',NEW.output_json IS NOT NULL));
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.execution_job_event() FROM public,anon,authenticated;
CREATE TRIGGER execution_job_event AFTER INSERT OR UPDATE ON public.execution_jobs FOR EACH ROW EXECUTE FUNCTION public.execution_job_event();

CREATE FUNCTION public.request_readiness_assignment(_project_id uuid,_idempotency_key uuid,_run_id uuid DEFAULT NULL) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE source jsonb; job uuid; existing public.execution_jobs;
BEGIN
 IF auth.uid() IS NULL OR auth.jwt()->>'client_id' IS NOT NULL THEN RAISE EXCEPTION 'First-party owner session required'; END IF;
 IF _idempotency_key IS NULL THEN RAISE EXCEPTION 'Request key required'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(auth.uid()::text,1));
 source:=public.readiness_source(_project_id,auth.uid());
 IF source IS NULL THEN RAISE EXCEPTION 'Business unavailable'; END IF;
 SELECT * INTO existing FROM public.execution_jobs WHERE user_id=auth.uid() AND idempotency_key=_idempotency_key;
 IF FOUND THEN
  IF existing.project_id<>_project_id OR existing.run_id IS DISTINCT FROM _run_id THEN RAISE EXCEPTION 'Request key already used for another assignment'; END IF;
  RETURN existing.id;
 END IF;
 INSERT INTO public.execution_jobs(project_id,user_id,run_id,input_json,input_version,idempotency_key) VALUES(_project_id,auth.uid(),_run_id,source,md5(source::text),_idempotency_key)
 ON CONFLICT(project_id,tool,input_version) DO NOTHING RETURNING id INTO job;
 IF job IS NULL THEN SELECT id INTO job FROM public.execution_jobs WHERE project_id=_project_id AND tool='blueprint_readiness_v1' AND input_version=md5(source::text); END IF;
 RETURN job;
END $$;
REVOKE ALL ON FUNCTION public.request_readiness_assignment(uuid,uuid,uuid) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.request_readiness_assignment(uuid,uuid,uuid) TO authenticated;

CREATE FUNCTION public.decide_readiness_assignment(_job_id uuid,_input_version text,_action text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE job public.execution_jobs; source jsonb; report jsonb;
BEGIN
 IF auth.uid() IS NULL OR auth.jwt()->>'client_id' IS NOT NULL THEN RAISE EXCEPTION 'First-party owner session required'; END IF;
 IF _action IS NULL OR _action NOT IN ('approve','reject','request_changes','pause','cancel','resume','refresh') THEN RAISE EXCEPTION 'Unsupported assignment action'; END IF;
 SELECT * INTO job FROM public.execution_jobs WHERE id=_job_id AND user_id=auth.uid() FOR UPDATE;
 IF NOT FOUND OR NOT EXISTS(SELECT 1 FROM public.business_projects WHERE id=job.project_id AND user_id=auth.uid()) THEN RAISE EXCEPTION 'Assignment unavailable'; END IF;
 IF job.status='completed' AND _action='approve' AND job.input_version=_input_version THEN RETURN jsonb_build_object('status','completed','already_completed',true); END IF;
 IF job.status IN ('completed','cancelled') THEN RAISE EXCEPTION 'Finished assignments cannot restart'; END IF;
 IF _input_version IS DISTINCT FROM job.input_version THEN RAISE EXCEPTION 'Assignment changed; reload before deciding'; END IF;
 IF _action IN ('refresh','resume') THEN
  IF (_action='resume' AND job.status<>'paused') OR (_action='refresh' AND job.status<>'revision_required') THEN RAISE EXCEPTION 'Action is not available in this state'; END IF;
  source:=public.readiness_source(job.project_id,auth.uid());
  UPDATE public.execution_jobs SET status='awaiting_approval',input_json=source,input_version=md5(source::text),approved_at=NULL,approved_input_version=NULL WHERE id=job.id;
  RETURN jsonb_build_object('status','awaiting_approval');
 END IF;
 IF _action='approve' THEN
  IF job.status<>'awaiting_approval' THEN RAISE EXCEPTION 'Assignment is not awaiting approval'; END IF;
  source:=public.readiness_source(job.project_id,auth.uid());
  IF source IS DISTINCT FROM job.input_json THEN
   UPDATE public.execution_jobs SET status='revision_required',approved_at=NULL,approved_input_version=NULL,error_info=jsonb_build_object('reason','Saved business information changed. Refresh the proposal and approve again.') WHERE id=job.id;
   RETURN jsonb_build_object('status','revision_required','reason','Business information changed; refresh and approve the new version.');
  END IF;
  UPDATE public.execution_jobs SET status='approved',approved_at=now(),approved_input_version=input_version WHERE id=job.id;
  UPDATE public.execution_jobs SET status='queued' WHERE id=job.id;
  UPDATE public.execution_jobs SET status='processing',started_at=now() WHERE id=job.id;
  report:=public.build_readiness_report(job.input_json);
  UPDATE public.execution_jobs SET status='awaiting_review',output_json=report WHERE id=job.id;
  UPDATE public.execution_jobs SET status='completed',quality_status='verified' WHERE id=job.id;
  RETURN jsonb_build_object('status','completed');
 END IF;
 UPDATE public.execution_jobs SET status=CASE _action WHEN 'reject' THEN 'cancelled' WHEN 'cancel' THEN 'cancelled' WHEN 'pause' THEN 'paused' ELSE 'revision_required' END,
 approved_at=NULL,approved_input_version=NULL WHERE id=job.id;
 RETURN jsonb_build_object('status',CASE _action WHEN 'reject' THEN 'cancelled' WHEN 'cancel' THEN 'cancelled' WHEN 'pause' THEN 'paused' ELSE 'revision_required' END);
END $$;
REVOKE ALL ON FUNCTION public.decide_readiness_assignment(uuid,text,text) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.decide_readiness_assignment(uuid,text,text) TO authenticated;
COMMENT ON TABLE public.execution_jobs IS 'Phase 2.1A: owner-approved zero-cost deterministic assignments. Synchronous transactional execution only; asynchronous leased workers and all paid tools remain locked. Existing nova_tasks remains the generation/credit record.';