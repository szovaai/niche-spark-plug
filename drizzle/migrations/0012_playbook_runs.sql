CREATE TABLE public.playbook_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.business_projects(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  playbook_id text NOT NULL,
  playbook_version text NOT NULL,
  mode text NOT NULL DEFAULT 'guided' CHECK (mode IN ('guided','assisted','autopilot')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','paused','cancelled','completed')),
  credit_ceiling integer NOT NULL DEFAULT 0 CHECK (credit_ceiling >= 0 AND credit_ceiling <= 10000),
  ended_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX playbook_runs_user_id_idx ON public.playbook_runs (user_id);
CREATE INDEX playbook_runs_project_id_idx ON public.playbook_runs (project_id, created_at DESC);
-- Duplicate execution prevention: one open run per business.
CREATE UNIQUE INDEX playbook_runs_one_open_idx ON public.playbook_runs (project_id) WHERE status IN ('active','paused');

CREATE TABLE public.playbook_run_approvals (
  run_id uuid NOT NULL REFERENCES public.playbook_runs(id) ON DELETE CASCADE,
  step_id text NOT NULL,
  user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (run_id, step_id)
);
CREATE INDEX playbook_run_approvals_user_id_idx ON public.playbook_run_approvals (user_id);

GRANT SELECT, INSERT, UPDATE ON public.playbook_runs TO authenticated;
GRANT SELECT, INSERT ON public.playbook_run_approvals TO authenticated;
GRANT ALL ON public.playbook_runs, public.playbook_run_approvals TO service_role;
REVOKE ALL ON public.playbook_runs, public.playbook_run_approvals FROM anon, public;

ALTER TABLE public.playbook_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.playbook_run_approvals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "playbook runs owner read" ON public.playbook_runs
  FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
-- Writes come from a first-party app session only: agent (OAuth client) tokens carry client_id.
CREATE POLICY "playbook runs owner insert" ON public.playbook_runs
  FOR INSERT TO authenticated WITH CHECK (
    (select auth.uid()) = user_id
    AND ((select auth.jwt()) ->> 'client_id') IS NULL
    AND project_id IN (SELECT p.id FROM public.business_projects p WHERE p.user_id = (select auth.uid()))
  );
CREATE POLICY "playbook runs owner update" ON public.playbook_runs
  FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id AND ((select auth.jwt()) ->> 'client_id') IS NULL)
  WITH CHECK ((select auth.uid()) = user_id AND ((select auth.jwt()) ->> 'client_id') IS NULL);

CREATE POLICY "playbook approvals owner read" ON public.playbook_run_approvals
  FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "playbook approvals owner insert" ON public.playbook_run_approvals
  FOR INSERT TO authenticated WITH CHECK (
    (select auth.uid()) = user_id
    AND ((select auth.jwt()) ->> 'client_id') IS NULL
    AND run_id IN (SELECT r.id FROM public.playbook_runs r WHERE r.user_id = (select auth.uid()) AND r.status = 'active')
  );

CREATE OR REPLACE FUNCTION public.playbook_runs_guard()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF OLD.status IN ('cancelled','completed') THEN
    RAISE EXCEPTION 'A finished run cannot be changed';
  END IF;
  IF NEW.project_id <> OLD.project_id OR NEW.user_id <> OLD.user_id
     OR NEW.playbook_id <> OLD.playbook_id OR NEW.playbook_version <> OLD.playbook_version
     OR NEW.created_at <> OLD.created_at THEN
    RAISE EXCEPTION 'A run cannot be moved or re-dated';
  END IF;
  NEW.updated_at := now();
  NEW.ended_at := CASE WHEN NEW.status IN ('cancelled','completed') THEN now() ELSE NULL END;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.playbook_runs_guard() FROM public, anon, authenticated;

CREATE TRIGGER playbook_runs_guard BEFORE UPDATE ON public.playbook_runs
  FOR EACH ROW EXECUTE FUNCTION public.playbook_runs_guard();