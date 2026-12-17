CREATE TABLE public.agent_business_access (
  project_id uuid PRIMARY KEY REFERENCES public.business_projects(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  access_level text NOT NULL DEFAULT 'read' CHECK (access_level IN ('read','draft')),
  credit_limit integer NOT NULL DEFAULT 0 CHECK (credit_limit >= 0),
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX agent_business_access_user_id_idx ON public.agent_business_access (user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.agent_business_access TO authenticated;
GRANT ALL ON public.agent_business_access TO service_role;

ALTER TABLE public.agent_business_access ENABLE ROW LEVEL SECURITY;

CREATE POLICY "agent access owner read" ON public.agent_business_access
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- Writes: owner of the business, from a first-party app session only.
-- OAuth client (agent) tokens carry a client_id claim and are refused.
CREATE POLICY "agent access owner insert" ON public.agent_business_access
  FOR INSERT TO authenticated WITH CHECK (
    auth.uid() = user_id
    AND (auth.jwt() ->> 'client_id') IS NULL
    AND EXISTS (SELECT 1 FROM public.business_projects p WHERE p.id = project_id AND p.user_id = auth.uid())
  );
CREATE POLICY "agent access owner update" ON public.agent_business_access
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id AND (auth.jwt() ->> 'client_id') IS NULL)
  WITH CHECK (
    auth.uid() = user_id
    AND (auth.jwt() ->> 'client_id') IS NULL
    AND EXISTS (SELECT 1 FROM public.business_projects p WHERE p.id = project_id AND p.user_id = auth.uid())
  );
CREATE POLICY "agent access owner delete" ON public.agent_business_access
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id AND (auth.jwt() ->> 'client_id') IS NULL);

CREATE TRIGGER agent_business_access_updated_at
  BEFORE UPDATE ON public.agent_business_access
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX IF NOT EXISTS audit_logs_user_action_created_idx ON public.audit_logs (user_id, action, created_at DESC);