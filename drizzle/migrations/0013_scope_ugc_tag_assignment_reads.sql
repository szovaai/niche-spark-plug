ALTER POLICY "Signed-in users read tag assignments" ON public.ugc_app_tag_assignments
  USING (app_id IN (SELECT a.id FROM public.ugc_apps a));

ALTER POLICY "Signed-in users read tag assignments" ON public.ugc_app_tag_assignments
  RENAME TO "Read tag assignments of visible apps";

CREATE INDEX IF NOT EXISTS ugc_app_tag_assignments_app_id_idx ON public.ugc_app_tag_assignments (app_id);