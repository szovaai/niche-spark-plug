-- LOCAL POSTGRESQL ONLY. No production URL, account or credit fixture is accepted.
CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;
CREATE SCHEMA auth;
GRANT USAGE ON SCHEMA public TO anon,authenticated,service_role;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('test.owner',true),'')::uuid $$;
CREATE FUNCTION auth.jwt() RETURNS jsonb LANGUAGE sql STABLE AS $$ SELECT coalesce(nullif(current_setting('test.jwt',true),''),'{}')::jsonb $$;
GRANT USAGE ON SCHEMA auth TO authenticated,service_role,anon;
CREATE TABLE public.profiles(id uuid PRIMARY KEY);
CREATE TABLE public.business_projects(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid,project_name text);
CREATE TABLE public.business_blueprints(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),project_id uuid,user_id uuid,niche text,target_audience text,customer_problem text,desired_outcome text,product_concept text,product_promise text,offer_summary text,price numeric,updated_at timestamptz DEFAULT now());
CREATE TABLE public.playbook_runs(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),project_id uuid,user_id uuid,status text DEFAULT 'active');
CREATE TABLE public.nova_tasks(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid,project_id uuid,task_name text,assigned_agent text,credit_cost integer,credits_reserved_at timestamptz,input_json jsonb,status text,output_json jsonb,credits_finalized_at timestamptz,completed_at timestamptz,error_message text);
CREATE TABLE public.credit_ledger(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid,delta integer,reason text,grant_key text,project_id uuid,task_id uuid,balance_after integer,created_at timestamptz DEFAULT now());
CREATE UNIQUE INDEX ledger_grant_key ON public.credit_ledger(user_id,grant_key) WHERE grant_key IS NOT NULL;
CREATE TABLE public.credit_reservations(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid,task_id uuid NOT NULL,amount integer,status text DEFAULT 'reserved',expires_at timestamptz DEFAULT now()+interval '10 minutes',created_at timestamptz DEFAULT now());
GRANT SELECT ON public.profiles,public.business_projects,public.credit_ledger,public.credit_reservations TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
CREATE VIEW public.v_credit_balance AS SELECT auth.uid() AS user_id,0::integer AS balance,0::integer AS reserved;
