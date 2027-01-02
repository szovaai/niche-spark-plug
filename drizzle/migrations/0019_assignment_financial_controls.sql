-- Assignment holds are a separate lifecycle from mandatory task-linked legacy reservations.
-- Both share credit_ledger as the ONLY balance, and the same per-owner transaction lock.
CREATE TABLE public.execution_tool_prices (
 tool text NOT NULL, version text NOT NULL, maximum_credits integer NOT NULL CHECK(maximum_credits>=0),
 maximum_attempts integer NOT NULL DEFAULT 1 CHECK(maximum_attempts=1), permissions jsonb NOT NULL DEFAULT '["business_owner","no_external_actions"]',
 PRIMARY KEY(tool,version)
);
GRANT SELECT ON public.execution_tool_prices TO authenticated;
GRANT ALL ON public.execution_tool_prices TO service_role;
ALTER TABLE public.execution_tool_prices ENABLE ROW LEVEL SECURITY;
CREATE POLICY "First party pricing reads" ON public.execution_tool_prices FOR SELECT TO authenticated USING ((select auth.uid()) IS NOT NULL AND (select auth.jwt()->>'client_id') IS NULL);
INSERT INTO public.execution_tool_prices(tool,version,maximum_credits) VALUES ('blueprint_readiness_v1','1.0.0',0);
CREATE TABLE public.execution_spending_limits (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES public.profiles(id),
 scope text NOT NULL CHECK(scope IN ('account','business','run')), scope_id uuid,
 daily_credits integer NOT NULL DEFAULT 0 CHECK(daily_credits>=0), monthly_credits integer NOT NULL DEFAULT 0 CHECK(monthly_credits>=0),
 assignment_credits integer NOT NULL DEFAULT 0 CHECK(assignment_credits>=0), workflow_credits integer NOT NULL DEFAULT 0 CHECK(workflow_credits>=0),
 revision_credits integer NOT NULL DEFAULT 0 CHECK(revision_credits>=0), concurrent_assignments integer NOT NULL DEFAULT 0 CHECK(concurrent_assignments>=0),
 frozen boolean NOT NULL DEFAULT false, updated_at timestamptz NOT NULL DEFAULT now(),
 CHECK((scope='account' AND scope_id IS NULL) OR (scope<>'account' AND scope_id IS NOT NULL))
);
CREATE UNIQUE INDEX execution_limits_scope_idx ON public.execution_spending_limits(user_id,scope,coalesce(scope_id,'00000000-0000-0000-0000-000000000000'::uuid));
CREATE INDEX execution_limits_scope_id_idx ON public.execution_spending_limits(scope_id);
GRANT SELECT ON public.execution_spending_limits TO authenticated;
GRANT ALL ON public.execution_spending_limits TO service_role;
ALTER TABLE public.execution_spending_limits ENABLE ROW LEVEL SECURITY;
CREATE POLICY "First party owner limit reads" ON public.execution_spending_limits FOR SELECT TO authenticated USING (user_id=(select auth.uid()) AND (select auth.jwt()->>'client_id') IS NULL);
CREATE TABLE public.assignment_credit_holds (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES public.profiles(id),
 project_id uuid NOT NULL REFERENCES public.business_projects(id), job_id uuid NOT NULL REFERENCES public.execution_jobs(id),
 run_id uuid REFERENCES public.playbook_runs(id), tool text NOT NULL, pricing_version text NOT NULL,
 input_version text NOT NULL, contract_version text NOT NULL, amount integer NOT NULL CHECK(amount>=0),
 actual_credits integer NOT NULL DEFAULT 0 CHECK(actual_credits>=0 AND actual_credits<=amount),
 status text NOT NULL DEFAULT 'reserved' CHECK(status IN ('reserved','finalized','released','reconciliation_required')),
 expires_at timestamptz NOT NULL DEFAULT (now()+interval '10 minutes'), provider_started_at timestamptz,
 evidence jsonb NOT NULL DEFAULT '{}', created_at timestamptz NOT NULL DEFAULT now(), settled_at timestamptz,
 UNIQUE(job_id,input_version), FOREIGN KEY(tool,pricing_version) REFERENCES public.execution_tool_prices(tool,version)
);
GRANT SELECT ON public.assignment_credit_holds TO authenticated;
GRANT ALL ON public.assignment_credit_holds TO service_role;
ALTER TABLE public.assignment_credit_holds ENABLE ROW LEVEL SECURITY;
CREATE POLICY "First party owner hold reads" ON public.assignment_credit_holds FOR SELECT TO authenticated USING (user_id=(select auth.uid()) AND (select auth.jwt()->>'client_id') IS NULL AND project_id IN (SELECT id FROM public.business_projects WHERE user_id=(select auth.uid())));
CREATE INDEX assignment_holds_user_idx ON public.assignment_credit_holds(user_id,status,created_at DESC);
CREATE INDEX assignment_holds_project_idx ON public.assignment_credit_holds(project_id,created_at DESC);
CREATE INDEX assignment_holds_run_idx ON public.assignment_credit_holds(run_id);
CREATE TABLE public.financial_transactions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES public.profiles(id),
 project_id uuid REFERENCES public.business_projects(id), job_id uuid REFERENCES public.execution_jobs(id), run_id uuid REFERENCES public.playbook_runs(id),
 tool text, pricing_version text, reservation_id uuid REFERENCES public.assignment_credit_holds(id), ledger_id uuid REFERENCES public.credit_ledger(id),
 transaction_type text NOT NULL CHECK(transaction_type IN ('reserved','consumed','released','reconciliation_required','freeze','resume','limits_changed')),
 amount integer NOT NULL CHECK(amount>=0), status text NOT NULL DEFAULT 'recorded', idempotency_key text NOT NULL,
 previous_transaction_id uuid REFERENCES public.financial_transactions(id), explanation text NOT NULL, evidence jsonb NOT NULL DEFAULT '{}',
 created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(user_id,idempotency_key)
);
GRANT SELECT ON public.financial_transactions TO authenticated;
GRANT ALL ON public.financial_transactions TO service_role;
ALTER TABLE public.financial_transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "First party owner financial history" ON public.financial_transactions FOR SELECT TO authenticated USING (user_id=(select auth.uid()) AND (select auth.jwt()->>'client_id') IS NULL);
CREATE INDEX financial_transactions_user_idx ON public.financial_transactions(user_id,created_at DESC,id);
CREATE INDEX financial_transactions_project_idx ON public.financial_transactions(project_id,created_at DESC);
CREATE INDEX financial_transactions_job_idx ON public.financial_transactions(job_id);
CREATE INDEX financial_transactions_run_idx ON public.financial_transactions(run_id);
CREATE INDEX financial_transactions_reservation_idx ON public.financial_transactions(reservation_id);
CREATE INDEX financial_transactions_ledger_idx ON public.financial_transactions(ledger_id);
CREATE INDEX financial_transactions_previous_idx ON public.financial_transactions(previous_transaction_id);
CREATE TRIGGER financial_history_append_only BEFORE UPDATE OR DELETE ON public.financial_transactions FOR EACH ROW EXECUTE FUNCTION public.execution_event_append_only();
-- Optional metering is private to trusted platform services; no fabricated expense or revenue rows.
CREATE TABLE public.execution_provider_costs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), job_id uuid NOT NULL REFERENCES public.execution_jobs(id), provider text NOT NULL,
 model text NOT NULL, usage jsonb, pricing_version text, estimated_cost numeric, verified_cost numeric, currency text,
 verification_status text NOT NULL DEFAULT 'unverified' CHECK(verification_status IN ('unverified','estimated','verified','reconciliation_required')),
 evidence jsonb NOT NULL DEFAULT '{}', created_at timestamptz NOT NULL DEFAULT now(),
 CHECK(estimated_cost IS NULL OR estimated_cost>=0), CHECK(verified_cost IS NULL OR verified_cost>=0)
);
GRANT ALL ON public.execution_provider_costs TO service_role;
REVOKE ALL ON public.execution_provider_costs FROM anon,authenticated;
ALTER TABLE public.execution_provider_costs ENABLE ROW LEVEL SECURITY;
CREATE INDEX execution_provider_costs_job_idx ON public.execution_provider_costs(job_id);

CREATE FUNCTION public.assignment_contract_version(_job public.execution_jobs,_price public.execution_tool_prices) RETURNS text LANGUAGE sql IMMUTABLE SET search_path=public AS $$
 SELECT md5(jsonb_build_object('input',_job.input_version,'outputs',_job.expected_outputs,'tool',_job.tool,'price',_price.maximum_credits,'price_version',_price.version,'permissions',_price.permissions,'attempts',_price.maximum_attempts)::text)
$$;
CREATE FUNCTION public.owner_reserved_credits(_user uuid) RETURNS bigint LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT coalesce((SELECT sum(amount) FROM public.credit_reservations WHERE user_id=_user AND status='reserved' AND expires_at>now()),0)
 +coalesce((SELECT sum(amount) FROM public.assignment_credit_holds WHERE user_id=_user AND status IN ('reserved','reconciliation_required')),0)
$$;
CREATE FUNCTION public.reserve_assignment_credits(_user uuid,_job_id uuid,_input_version text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE j public.execution_jobs; p public.execution_tool_prices; h public.assignment_credit_holds; l public.execution_spending_limits;
 balance bigint; held bigint; cost integer; day_start timestamptz:=date_trunc('day',now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC';
 month_start timestamptz:=date_trunc('month',now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC'; used_day bigint; used_month bigint; used_run bigint; pending bigint; concurrent_count bigint; contract text;
BEGIN
 IF _user IS NULL THEN RAISE EXCEPTION 'Owner required'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(_user::text,0));
 SELECT * INTO j FROM public.execution_jobs WHERE id=_job_id AND user_id=_user FOR UPDATE;
 IF NOT FOUND OR NOT EXISTS(SELECT 1 FROM public.business_projects WHERE id=j.project_id AND user_id=_user) THEN RAISE EXCEPTION 'Assignment unavailable'; END IF;
 SELECT * INTO p FROM public.execution_tool_prices WHERE tool=j.tool AND version=j.playbook_version;
 IF NOT FOUND THEN RAISE EXCEPTION 'Tool execution locked'; END IF;
 contract:=public.assignment_contract_version(j,p); cost:=p.maximum_credits;
 SELECT * INTO h FROM public.assignment_credit_holds WHERE job_id=j.id AND input_version=_input_version;
 IF FOUND THEN
  IF h.contract_version<>contract THEN RAISE EXCEPTION 'Material proposal changed; fresh approval required'; END IF;
  RETURN jsonb_build_object('reservation_id',h.id,'status',h.status,'amount',h.amount,'already_reserved',true);
 END IF;
 IF j.status<>'approved' OR j.input_version IS DISTINCT FROM _input_version OR j.approved_input_version IS DISTINCT FROM _input_version OR j.approved_at IS NULL THEN RAISE EXCEPTION 'Exact approved assignment required'; END IF;
 IF j.run_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.playbook_runs WHERE id=j.run_id AND user_id=_user AND project_id=j.project_id AND status='active') THEN RAISE EXCEPTION 'Active owned run required'; END IF;
 -- Missing limits are zero. Free internal reports remain usable during a spending freeze.
 IF cost>0 THEN
  IF NOT EXISTS(SELECT 1 FROM public.execution_spending_limits WHERE user_id=_user AND scope='account') OR NOT EXISTS(SELECT 1 FROM public.execution_spending_limits WHERE user_id=_user AND scope='business' AND scope_id=j.project_id) OR (j.run_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.execution_spending_limits WHERE user_id=_user AND scope='run' AND scope_id=j.run_id)) THEN RAISE EXCEPTION 'Automatic budget is zero'; END IF;
  FOR l IN SELECT * FROM public.execution_spending_limits WHERE user_id=_user AND (scope='account' OR (scope='business' AND scope_id=j.project_id) OR (scope='run' AND scope_id=j.run_id)) LOOP
   IF l.frozen THEN RAISE EXCEPTION 'Spending frozen'; END IF;
   SELECT coalesce(sum(amount) FILTER(WHERE created_at>=day_start),0),coalesce(sum(amount) FILTER(WHERE created_at>=month_start),0),coalesce(sum(amount),0)
    INTO used_day,used_month,used_run FROM public.financial_transactions WHERE user_id=_user AND transaction_type='consumed' AND (l.scope='account' OR (l.scope='business' AND project_id=j.project_id) OR (l.scope='run' AND run_id=j.run_id));
   -- Account and business periods include legacy manual consumption as well.
   IF l.scope IN ('account','business') THEN
    SELECT used_day+coalesce(sum(-delta) FILTER(WHERE created_at>=day_start),0),used_month+coalesce(sum(-delta) FILTER(WHERE created_at>=month_start),0) INTO used_day,used_month
     FROM public.credit_ledger WHERE user_id=_user AND delta<0 AND NOT EXISTS(SELECT 1 FROM public.financial_transactions f WHERE f.ledger_id=credit_ledger.id) AND (l.scope='account' OR project_id=j.project_id OR task_id IN (SELECT id FROM public.nova_tasks WHERE project_id=j.project_id));
   END IF;
   SELECT coalesce(sum(amount),0),count(*) FILTER(WHERE amount>0) INTO pending,concurrent_count FROM public.assignment_credit_holds WHERE user_id=_user AND status IN ('reserved','reconciliation_required') AND (l.scope='account' OR (l.scope='business' AND project_id=j.project_id) OR (l.scope='run' AND run_id=j.run_id));
   IF l.scope IN ('account','business') THEN
    SELECT pending+coalesce(sum(r.amount),0),concurrent_count+count(*) INTO pending,concurrent_count FROM public.credit_reservations r LEFT JOIN public.nova_tasks t ON t.id=r.task_id WHERE r.user_id=_user AND r.status='reserved' AND r.expires_at>now() AND (l.scope='account' OR t.project_id=j.project_id);
   END IF;
   IF cost>l.assignment_credits OR cost>l.revision_credits OR cost+used_day+pending>l.daily_credits OR cost+used_month+pending>l.monthly_credits OR concurrent_count>=l.concurrent_assignments OR (j.run_id IS NOT NULL AND l.scope='run' AND cost+used_run+pending>l.workflow_credits) THEN RAISE EXCEPTION 'Spending limit exceeded'; END IF;
   IF j.run_id IS NOT NULL AND l.scope='business' AND cost+(SELECT coalesce(sum(amount),0) FROM public.financial_transactions WHERE run_id=j.run_id AND transaction_type='consumed')+(SELECT coalesce(sum(amount),0) FROM public.assignment_credit_holds WHERE run_id=j.run_id AND status IN ('reserved','reconciliation_required'))>l.workflow_credits THEN RAISE EXCEPTION 'Workflow spending limit exceeded'; END IF;
  END LOOP;
 END IF;
 SELECT coalesce(sum(delta),0) INTO balance FROM public.credit_ledger WHERE user_id=_user;
 held:=public.owner_reserved_credits(_user);
 IF cost>balance-held THEN RAISE EXCEPTION 'Insufficient credits'; END IF;
 INSERT INTO public.assignment_credit_holds(user_id,project_id,job_id,run_id,tool,pricing_version,input_version,contract_version,amount)
 VALUES(_user,j.project_id,j.id,j.run_id,j.tool,p.version,_input_version,contract,cost) RETURNING * INTO h;
 INSERT INTO public.financial_transactions(user_id,project_id,job_id,run_id,tool,pricing_version,reservation_id,transaction_type,amount,idempotency_key,explanation)
 VALUES(_user,j.project_id,j.id,j.run_id,j.tool,p.version,h.id,'reserved',cost,'reserve:'||h.id,'Canonical maximum reserved; no provider execution authorized.');
 RETURN jsonb_build_object('reservation_id',h.id,'status',h.status,'amount',cost,'available',balance-held-cost);
END $$;

CREATE FUNCTION public.settle_assignment_credits(_user uuid,_hold_id uuid,_action text,_actual integer DEFAULT NULL,_evidence jsonb DEFAULT '{}') RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE h public.assignment_credit_holds; j public.execution_jobs; p public.execution_tool_prices; balance bigint; ledger uuid; previous uuid; kind text;
BEGIN
 IF _user IS NULL OR _action IS NULL OR _action NOT IN ('finalize','release','reconcile') THEN RAISE EXCEPTION 'Invalid settlement'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(_user::text,0));
 SELECT * INTO h FROM public.assignment_credit_holds WHERE id=_hold_id AND user_id=_user FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Reservation unavailable'; END IF;
 IF h.status IN ('finalized','released') THEN
  IF (_action='finalize' AND h.status='finalized' AND _actual=h.actual_credits) OR (_action='release' AND h.status='released') THEN RETURN jsonb_build_object('status',h.status,'already_settled',true,'actual',h.actual_credits); END IF;
  RAISE EXCEPTION 'Settled reservations cannot reopen';
 END IF;
 IF h.status='reconciliation_required' THEN RETURN jsonb_build_object('status',h.status,'resolution_locked',true); END IF;
 SELECT * INTO j FROM public.execution_jobs WHERE id=h.job_id AND user_id=_user FOR UPDATE;
 IF NOT FOUND OR NOT EXISTS(SELECT 1 FROM public.business_projects WHERE id=h.project_id AND user_id=_user) THEN RAISE EXCEPTION 'Assignment unavailable'; END IF;
 SELECT * INTO p FROM public.execution_tool_prices WHERE tool=h.tool AND version=h.pricing_version;
 SELECT id INTO previous FROM public.financial_transactions WHERE reservation_id=h.id ORDER BY created_at DESC,id DESC LIMIT 1;
 IF _action='reconcile' OR (_action='release' AND h.provider_started_at IS NOT NULL) OR (_action='finalize' AND h.expires_at<=now()) THEN
  UPDATE public.assignment_credit_holds SET status='reconciliation_required',evidence=_evidence WHERE id=h.id;
  INSERT INTO public.financial_transactions(user_id,project_id,job_id,run_id,tool,pricing_version,reservation_id,transaction_type,amount,idempotency_key,previous_transaction_id,explanation,evidence)
  VALUES(_user,h.project_id,h.job_id,h.run_id,h.tool,h.pricing_version,h.id,'reconciliation_required',h.amount,'reconcile:'||h.id,previous,'Uncertain outcome: retain the hold. Retry, refund and resolution are locked.',_evidence);
  RETURN jsonb_build_object('status','reconciliation_required');
 END IF;
 IF _action='finalize' THEN
  IF _actual IS NULL OR _actual<0 OR _actual>h.amount OR j.input_version<>h.input_version OR j.approved_input_version IS DISTINCT FROM h.input_version OR h.contract_version IS DISTINCT FROM public.assignment_contract_version(j,p) OR j.status NOT IN ('awaiting_review','completed') OR j.quality_status<>'verified' OR j.output_json IS NULL THEN RAISE EXCEPTION 'Verified exact-version output and authorized charge required'; END IF;
  -- The only production contract has independently deterministic verification.
  IF j.tool='blueprint_readiness_v1' AND (_actual<>0 OR j.output_json IS DISTINCT FROM public.build_readiness_report(j.input_json)) THEN RAISE EXCEPTION 'Readiness output verification failed'; END IF;
  IF h.amount>0 AND coalesce(_evidence->>'verification','')<>'verified' THEN RAISE EXCEPTION 'Verified settlement evidence required'; END IF;
  SELECT coalesce(sum(delta),0) INTO balance FROM public.credit_ledger WHERE user_id=_user;
  IF balance<_actual THEN RAISE EXCEPTION 'Insufficient credits'; END IF;
  IF _actual>0 THEN
   INSERT INTO public.credit_ledger(user_id,delta,reason,grant_key,project_id,balance_after) VALUES(_user,-_actual,'assignment:'||h.tool,'assignment_charge:'||h.id,h.project_id,balance-_actual) RETURNING id INTO ledger;
  END IF;
  INSERT INTO public.financial_transactions(user_id,project_id,job_id,run_id,tool,pricing_version,reservation_id,ledger_id,transaction_type,amount,idempotency_key,previous_transaction_id,explanation,evidence)
  VALUES(_user,h.project_id,h.job_id,h.run_id,h.tool,h.pricing_version,h.id,ledger,'consumed',_actual,'consume:'||h.id,previous,'Verified authorized assignment charge.',_evidence) RETURNING id INTO previous;
  UPDATE public.assignment_credit_holds SET status='finalized',actual_credits=_actual,evidence=_evidence,settled_at=now() WHERE id=h.id;
  IF h.amount>_actual THEN
   INSERT INTO public.financial_transactions(user_id,project_id,job_id,run_id,tool,pricing_version,reservation_id,transaction_type,amount,idempotency_key,previous_transaction_id,explanation)
   VALUES(_user,h.project_id,h.job_id,h.run_id,h.tool,h.pricing_version,h.id,'released',h.amount-_actual,'unused:'||h.id,previous,'Unused authorized reservation returned to availability.');
  END IF;
  RETURN jsonb_build_object('status','finalized','actual',_actual,'released',h.amount-_actual);
 END IF;
 UPDATE public.assignment_credit_holds SET status='released',settled_at=now(),evidence=_evidence WHERE id=h.id;
 INSERT INTO public.financial_transactions(user_id,project_id,job_id,run_id,tool,pricing_version,reservation_id,transaction_type,amount,idempotency_key,previous_transaction_id,explanation,evidence)
 VALUES(_user,h.project_id,h.job_id,h.run_id,h.tool,h.pricing_version,h.id,'released',h.amount,'release:'||h.id,previous,'No provider operation started; unspent reservation released.',_evidence);
 RETURN jsonb_build_object('status','released','released',h.amount);
END $$;

CREATE FUNCTION public.readiness_financial_event() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE hold uuid;
BEGIN
 IF NEW.status='approved' AND OLD.status<>NEW.status THEN PERFORM public.reserve_assignment_credits(NEW.user_id,NEW.id,NEW.input_version); END IF;
 IF NEW.status='completed' AND OLD.status<>NEW.status THEN
  SELECT id INTO hold FROM public.assignment_credit_holds WHERE job_id=NEW.id AND input_version=NEW.input_version;
  PERFORM public.settle_assignment_credits(NEW.user_id,hold,'finalize',0,jsonb_build_object('verification','verified','method','deterministic readiness report'));
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER readiness_accounting AFTER UPDATE OF status ON public.execution_jobs FOR EACH ROW EXECUTE FUNCTION public.readiness_financial_event();

CREATE FUNCTION public.set_execution_spending_control(_scope text,_scope_id uuid,_freeze boolean,_limits jsonb DEFAULT NULL,_confirm boolean DEFAULT false) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE u uuid:=auth.uid(); row public.execution_spending_limits; k text; v integer; action text;
BEGIN
 IF u IS NULL OR auth.jwt()->>'client_id' IS NOT NULL THEN RAISE EXCEPTION 'First-party owner required'; END IF;
 IF _scope IS NULL OR _scope NOT IN ('account','business','run') OR (_scope='account' AND _scope_id IS NOT NULL) OR (_scope<>'account' AND _scope_id IS NULL) OR _freeze IS NULL THEN RAISE EXCEPTION 'Invalid scope'; END IF;
 IF _scope='business' AND NOT EXISTS(SELECT 1 FROM public.business_projects WHERE id=_scope_id AND user_id=u) THEN RAISE EXCEPTION 'Business unavailable'; END IF;
 IF _scope='run' AND NOT EXISTS(SELECT 1 FROM public.playbook_runs WHERE id=_scope_id AND user_id=u) THEN RAISE EXCEPTION 'Run unavailable'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(u::text,0));
 IF _limits IS NOT NULL AND jsonb_typeof(_limits)<>'object' THEN RAISE EXCEPTION 'Invalid limits'; END IF;
 IF _limits IS NOT NULL THEN
  FOR k IN SELECT jsonb_object_keys(_limits) LOOP
   IF k NOT IN ('daily_credits','monthly_credits','assignment_credits','workflow_credits','revision_credits','concurrent_assignments') OR jsonb_typeof(_limits->k)<>'number' OR (_limits->>k)!~'^[0-9]+$' THEN RAISE EXCEPTION 'Invalid spending limit'; END IF;
   v:=(_limits->>k)::integer;
   IF v>1000000 THEN RAISE EXCEPTION 'Spending limit too large'; END IF;
  END LOOP;
 END IF;
 SELECT * INTO row FROM public.execution_spending_limits WHERE user_id=u AND scope=_scope AND scope_id IS NOT DISTINCT FROM _scope_id FOR UPDATE;
 IF NOT FOUND THEN INSERT INTO public.execution_spending_limits(user_id,scope,scope_id) VALUES(u,_scope,_scope_id) RETURNING * INTO row; END IF;
 IF (row.frozen AND NOT _freeze) OR EXISTS(SELECT 1 FROM jsonb_each_text(coalesce(_limits,'{}')) x WHERE x.value::integer>coalesce((to_jsonb(row)->>x.key)::integer,0)) THEN
  IF _confirm IS DISTINCT FROM true THEN RAISE EXCEPTION 'Explicit owner confirmation required'; END IF;
 END IF;
 UPDATE public.execution_spending_limits SET frozen=_freeze,
 daily_credits=coalesce((_limits->>'daily_credits')::integer,daily_credits),monthly_credits=coalesce((_limits->>'monthly_credits')::integer,monthly_credits),
 assignment_credits=coalesce((_limits->>'assignment_credits')::integer,assignment_credits),workflow_credits=coalesce((_limits->>'workflow_credits')::integer,workflow_credits),
 revision_credits=coalesce((_limits->>'revision_credits')::integer,revision_credits),concurrent_assignments=coalesce((_limits->>'concurrent_assignments')::integer,concurrent_assignments),updated_at=now()
 WHERE id=row.id;
 action:=CASE WHEN _limits IS NOT NULL THEN 'limits_changed' WHEN _freeze THEN 'freeze' ELSE 'resume' END;
 INSERT INTO public.financial_transactions(user_id,project_id,run_id,transaction_type,amount,idempotency_key,explanation,evidence)
 VALUES(u,CASE WHEN _scope='business' THEN _scope_id ELSE NULL END,CASE WHEN _scope='run' THEN _scope_id ELSE NULL END,action,0,'control:'||gen_random_uuid(),'Owner-authorized spending control; paid execution remains locked.',jsonb_build_object('scope',_scope,'scope_id',_scope_id,'frozen',_freeze,'limits',_limits));
 -- Existing zero-cost assignments are deliberately not paused by a financial freeze.
 RETURN jsonb_build_object('frozen',_freeze,'automatic_spending','locked');
END $$;

CREATE FUNCTION public.financial_summary(_project_id uuid DEFAULT NULL,_from timestamptz DEFAULT NULL,_to timestamptz DEFAULT NULL) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE u uuid:=auth.uid(); b bigint; r bigint; used bigint; month_used bigint; holds jsonb; activity jsonb; limits jsonb; breakdown jsonb; from_date timestamptz:=coalesce(_from,date_trunc('month',now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC'); to_date timestamptz:=coalesce(_to,now());
BEGIN
 IF u IS NULL OR auth.jwt()->>'client_id' IS NOT NULL THEN RAISE EXCEPTION 'First-party owner required'; END IF;
 IF _project_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.business_projects WHERE id=_project_id AND user_id=u) THEN RAISE EXCEPTION 'Business unavailable'; END IF;
 IF from_date>to_date THEN RAISE EXCEPTION 'Invalid date range'; END IF;
 SELECT coalesce(sum(delta),0) INTO b FROM public.credit_ledger WHERE user_id=u;
 r:=public.owner_reserved_credits(u);
 SELECT coalesce(sum(-delta),0) INTO month_used FROM public.credit_ledger WHERE user_id=u AND delta<0 AND created_at>=date_trunc('month',now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC';
 SELECT coalesce(sum(-delta),0) INTO used FROM public.credit_ledger l WHERE user_id=u AND delta<0 AND created_at BETWEEN from_date AND to_date AND (_project_id IS NULL OR project_id=_project_id OR task_id IN (SELECT id FROM public.nova_tasks WHERE project_id=_project_id AND user_id=u));
 SELECT coalesce(jsonb_agg(to_jsonb(x)),'[]') INTO limits FROM (SELECT scope,scope_id,daily_credits,monthly_credits,assignment_credits,workflow_credits,revision_credits,concurrent_assignments,frozen FROM public.execution_spending_limits WHERE user_id=u AND (scope='account' OR _project_id IS NULL OR scope_id=_project_id OR scope_id IN (SELECT id FROM public.playbook_runs WHERE project_id=_project_id AND user_id=u))) x;
 SELECT coalesce(jsonb_agg(to_jsonb(x)),'[]') INTO holds FROM (SELECT id,project_id,job_id,amount,status,expires_at FROM public.assignment_credit_holds WHERE user_id=u AND status IN ('reserved','reconciliation_required') AND (_project_id IS NULL OR project_id=_project_id) ORDER BY created_at DESC,id DESC LIMIT 25) x;
 SELECT coalesce(jsonb_agg(to_jsonb(x)),'[]') INTO activity FROM (
  SELECT * FROM (
   SELECT l.id,l.created_at,l.delta AS amount,l.reason AS explanation,coalesce(l.project_id,t.project_id) AS project_id,CASE WHEN EXISTS(SELECT 1 FROM public.financial_transactions f WHERE f.ledger_id=l.id) THEN 'assignment charge' WHEN l.delta<0 THEN 'legacy manual generation' ELSE 'credits issued / adjustment' END AS category FROM public.credit_ledger l LEFT JOIN public.nova_tasks t ON t.id=l.task_id WHERE l.user_id=u AND l.created_at BETWEEN from_date AND to_date AND (_project_id IS NULL OR coalesce(l.project_id,t.project_id)=_project_id)
   UNION ALL SELECT id,created_at,amount,explanation,project_id,transaction_type FROM public.financial_transactions WHERE user_id=u AND ledger_id IS NULL AND created_at BETWEEN from_date AND to_date AND (_project_id IS NULL OR project_id=_project_id)
  ) a ORDER BY created_at DESC,id DESC LIMIT 50
 ) x;
 SELECT coalesce(jsonb_agg(to_jsonb(x)),'[]') INTO breakdown FROM (SELECT coalesce(p.project_name,'Unattributed legacy usage') AS business,sum(-l.delta) AS consumed FROM public.credit_ledger l LEFT JOIN public.nova_tasks t ON t.id=l.task_id LEFT JOIN public.business_projects p ON p.id=coalesce(l.project_id,t.project_id) AND p.user_id=u WHERE l.user_id=u AND l.delta<0 AND l.created_at BETWEEN from_date AND to_date AND (_project_id IS NULL OR coalesce(l.project_id,t.project_id)=_project_id) GROUP BY p.project_name ORDER BY sum(-l.delta) DESC) x;
 RETURN jsonb_build_object('balance',b,'reserved',r,'available',b-r,'used_this_month',month_used,'filtered_consumed',used,'automatic_spending','locked','remaining_execution_budget',0,'limits',limits,'outstanding',holds,'recent_activity',activity,'business_usage',breakdown,'timezone','UTC','provider_cost','unavailable','refunds','unsupported','reconciliation_resolution','locked');
END $$;
CREATE FUNCTION public.assignment_cost_preview(_job_id uuid) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE j public.execution_jobs; p public.execution_tool_prices; s jsonb;
BEGIN
 IF auth.uid() IS NULL OR auth.jwt()->>'client_id' IS NOT NULL THEN RAISE EXCEPTION 'First-party owner required'; END IF;
 SELECT * INTO j FROM public.execution_jobs WHERE id=_job_id AND user_id=auth.uid();
 IF NOT FOUND THEN RAISE EXCEPTION 'Assignment unavailable'; END IF;
 SELECT * INTO p FROM public.execution_tool_prices WHERE tool=j.tool AND version=j.playbook_version;
 s:=public.financial_summary(j.project_id);
 RETURN jsonb_build_object('estimated',p.maximum_credits,'maximum',p.maximum_credits,'available',s->'available','remaining',(s->>'available')::bigint-p.maximum_credits,'limits',s->'limits','contract_version',public.assignment_contract_version(j,p),'external_consequences','none','execution',CASE WHEN p.maximum_credits=0 AND j.tool='blueprint_readiness_v1' THEN 'zero-credit internal report available' ELSE 'paid execution locked' END);
END $$;
-- This aggregate is also the deterministic, owner-authorized Atlas financial interface.
REVOKE ALL ON FUNCTION public.assignment_contract_version(public.execution_jobs,public.execution_tool_prices),public.owner_reserved_credits(uuid),public.reserve_assignment_credits(uuid,uuid,text),public.settle_assignment_credits(uuid,uuid,text,integer,jsonb),public.readiness_financial_event() FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.assignment_contract_version(public.execution_jobs,public.execution_tool_prices),public.owner_reserved_credits(uuid),public.reserve_assignment_credits(uuid,uuid,text),public.settle_assignment_credits(uuid,uuid,text,integer,jsonb),public.readiness_financial_event() TO service_role;
REVOKE ALL ON FUNCTION public.set_execution_spending_control(text,uuid,boolean,jsonb,boolean),public.financial_summary(uuid,timestamptz,timestamptz),public.assignment_cost_preview(uuid) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.set_execution_spending_control(text,uuid,boolean,jsonb,boolean),public.financial_summary(uuid,timestamptz,timestamptz),public.assignment_cost_preview(uuid) TO authenticated,service_role;
REVOKE INSERT,UPDATE,DELETE ON public.execution_tool_prices,public.execution_spending_limits,public.assignment_credit_holds,public.financial_transactions FROM anon,authenticated;
CREATE OR REPLACE VIEW public.v_credit_balance WITH (security_invoker=true) AS
 SELECT auth.uid() AS user_id,coalesce((SELECT sum(delta) FROM public.credit_ledger WHERE user_id=auth.uid()),0)::integer AS balance,
 (coalesce((SELECT sum(amount) FROM public.credit_reservations WHERE user_id=auth.uid() AND status='reserved' AND expires_at>now()),0)+coalesce((SELECT sum(amount) FROM public.assignment_credit_holds WHERE user_id=auth.uid() AND status IN ('reserved','reconciliation_required')),0))::integer AS reserved WHERE auth.uid() IS NOT NULL;
-- Keep the existing canonical manual prices and workflow, while sharing assignment holds.
CREATE OR REPLACE FUNCTION public.reserve_task_credits_for_user(_user_id uuid,_project_id uuid,_task_name text,_assigned_agent text,_cost integer,_input jsonb DEFAULT '{}') RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_price int; v_balance int; v_reserved int; v_task uuid; v_res uuid;
BEGIN
 IF _user_id IS NULL THEN RETURN jsonb_build_object('ok',false,'error','unauthenticated'); END IF;
 v_price:=CASE _task_name WHEN 'opportunity_shortlist' THEN 2 WHEN 'validation_report' THEN 2 WHEN 'product_concepts' THEN 2 WHEN 'product_outline' THEN 2 WHEN 'product_section' THEN 1 WHEN 'offer_architecture' THEN 2 WHEN 'payments_plan' THEN 1 WHEN 'content_plan' THEN 2 WHEN 'launch_plan' THEN 2 WHEN 'launch_retro' THEN 2 ELSE NULL END;
 IF v_price IS NULL OR _cost IS DISTINCT FROM v_price THEN RETURN jsonb_build_object('ok',false,'error','invalid_task_price'); END IF;
 IF _project_id IS NULL OR NOT EXISTS(SELECT 1 FROM public.business_projects WHERE id=_project_id AND user_id=_user_id) THEN RETURN jsonb_build_object('ok',false,'error','project_forbidden'); END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(_user_id::text,0));
 SELECT coalesce(sum(delta),0)::int INTO v_balance FROM public.credit_ledger WHERE user_id=_user_id;
 v_reserved:=public.owner_reserved_credits(_user_id);
 IF v_balance-v_reserved<v_price THEN RETURN jsonb_build_object('ok',false,'error','insufficient_credits','available',v_balance-v_reserved,'required',v_price); END IF;
 INSERT INTO public.nova_tasks(user_id,project_id,task_name,assigned_agent,credit_cost,credits_reserved_at,input_json,status) VALUES(_user_id,_project_id,_task_name,_assigned_agent,v_price,now(),_input,'running') RETURNING id INTO v_task;
 INSERT INTO public.credit_reservations(user_id,task_id,amount) VALUES(_user_id,v_task,v_price) RETURNING id INTO v_res;
 RETURN jsonb_build_object('ok',true,'task_id',v_task,'reservation_id',v_res,'balance',v_balance,'available',v_balance-v_reserved-v_price);
END $$;
