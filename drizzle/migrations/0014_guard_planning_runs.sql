CREATE OR REPLACE FUNCTION public.playbook_runs_guard()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.status <> 'active' OR NEW.credit_ceiling <> 0 OR NEW.playbook_id <> 'digital-product-business-builder' OR NEW.playbook_version <> '1.1.0' THEN
      RAISE EXCEPTION 'New runs must use the current playbook, start active, and authorize zero automatic spending';
    END IF;
    NEW.created_at := now(); NEW.updated_at := now(); NEW.ended_at := NULL;
    RETURN NEW;
  END IF;
  IF OLD.status IN ('cancelled','completed') THEN RAISE EXCEPTION 'A finished run cannot be changed'; END IF;
  IF NEW.id IS DISTINCT FROM OLD.id OR NEW.project_id IS DISTINCT FROM OLD.project_id OR NEW.user_id IS DISTINCT FROM OLD.user_id
    OR NEW.playbook_id IS DISTINCT FROM OLD.playbook_id OR NEW.playbook_version IS DISTINCT FROM OLD.playbook_version
    OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN RAISE EXCEPTION 'A run cannot be moved or re-dated'; END IF;
  IF NEW.status = 'completed' THEN RAISE EXCEPTION 'Completion requires an asset verification engine; planning runs cannot mark a business complete'; END IF;
  IF NOT (NEW.status = OLD.status OR (OLD.status='active' AND NEW.status IN ('paused','cancelled')) OR (OLD.status='paused' AND NEW.status IN ('active','cancelled'))) THEN
    RAISE EXCEPTION 'Invalid run transition';
  END IF;
  IF NEW.credit_ceiling IS DISTINCT FROM OLD.credit_ceiling AND NEW.credit_ceiling <> 0 THEN RAISE EXCEPTION 'Automatic spending is locked until reservations are enforceable'; END IF;
  NEW.updated_at := now(); NEW.ended_at := CASE WHEN NEW.status='cancelled' THEN now() ELSE NULL END;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.playbook_runs_guard() FROM public, anon, authenticated;
CREATE TRIGGER playbook_runs_insert_guard BEFORE INSERT ON public.playbook_runs FOR EACH ROW EXECUTE FUNCTION public.playbook_runs_guard();
CREATE OR REPLACE FUNCTION public.playbook_approval_guard()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE r public.playbook_runs;
BEGIN
  SELECT * INTO r FROM public.playbook_runs WHERE id=NEW.run_id FOR UPDATE;
  IF NOT FOUND OR r.user_id IS DISTINCT FROM NEW.user_id OR r.status <> 'active' OR r.playbook_id <> 'digital-product-business-builder' OR r.playbook_version <> '1.1.0' THEN
    RAISE EXCEPTION 'Approval requires an active owned run of the current playbook';
  END IF;
  IF NOT (NEW.step_id = ANY(ARRAY['research-market','identify-needs','validate-demand','define-audience','business-blueprint','design-product','generate-product','branding-packaging','pricing-offer','sales-letter','bumps-upsells','storefront-content','welcome-emails','value-emails','checkout-delivery','install-tracking','verify-readiness','viraldna-handoff'])) THEN
    RAISE EXCEPTION 'Unknown playbook step';
  END IF;
  NEW.created_at := now(); RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.playbook_approval_guard() FROM public, anon, authenticated;
CREATE TRIGGER playbook_approval_guard BEFORE INSERT ON public.playbook_run_approvals FOR EACH ROW EXECUTE FUNCTION public.playbook_approval_guard();
COMMENT ON COLUMN public.playbook_runs.credit_ceiling IS 'Planning-only: new runs authorize zero automatic spending until enforced reservations exist. Legacy positive values do not authorize execution.';