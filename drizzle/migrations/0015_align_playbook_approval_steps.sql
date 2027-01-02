CREATE OR REPLACE FUNCTION public.playbook_approval_guard()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE r public.playbook_runs;
BEGIN
  SELECT * INTO r FROM public.playbook_runs WHERE id=NEW.run_id FOR UPDATE;
  IF NOT FOUND OR r.user_id IS DISTINCT FROM NEW.user_id OR r.status <> 'active' OR r.playbook_id <> 'digital-product-business-builder' OR r.playbook_version <> '1.1.0' THEN
    RAISE EXCEPTION 'Approval requires an active owned run of the current playbook';
  END IF;
  IF NOT (NEW.step_id = ANY(ARRAY['research-market','identify-needs','validate-demand','define-audience','create-blueprint','design-product','generate-product','brand-packaging','pricing-offer','sales-letter','bumps-upsells','storefront-content','welcome-emails','value-emails','checkout-delivery','install-tracking','verify-readiness','viraldna-handoff'])) THEN
    RAISE EXCEPTION 'Unknown playbook step';
  END IF;
  NEW.created_at := now(); RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.playbook_approval_guard() FROM public, anon, authenticated;