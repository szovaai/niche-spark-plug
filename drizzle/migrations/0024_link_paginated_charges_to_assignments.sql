-- Read-only, keyset-paginated financial reporting. No ledger mutations or new balance.
CREATE OR REPLACE FUNCTION public.financial_history_page(
 _kind text DEFAULT 'activity', _project_id uuid DEFAULT NULL,
 _from timestamptz DEFAULT NULL, _to timestamptz DEFAULT NULL,
 _before_time timestamptz DEFAULT NULL, _before_id text DEFAULT NULL, _page_size integer DEFAULT 20
) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE u uuid:=auth.uid(); start_date timestamptz:=coalesce(_from,date_trunc('month',now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC');
 end_date timestamptz:=coalesce(_to,now()); result jsonb; more boolean;
BEGIN
 IF u IS NULL OR auth.jwt()->>'client_id' IS NOT NULL THEN RAISE EXCEPTION 'First-party owner required'; END IF;
 IF _kind IS NULL OR _kind NOT IN ('activity','holds') OR _page_size IS NULL OR _page_size<1 OR _page_size>50 OR
 (_before_time IS NULL)<>(_before_id IS NULL) OR length(_before_id)>100 THEN RAISE EXCEPTION 'Invalid history request'; END IF;
 IF start_date>end_date THEN RAISE EXCEPTION 'Invalid date range'; END IF;
 IF _project_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.business_projects WHERE id=_project_id AND user_id=u) THEN RAISE EXCEPTION 'Business unavailable'; END IF;
 IF _kind='activity' THEN
  WITH history AS (
   SELECT 'ledger:'||l.id::text AS id,l.created_at,l.delta AS amount,l.reason AS explanation,
    coalesce(l.project_id,t.project_id) AS project_id,coalesce((SELECT f.job_id FROM public.financial_transactions f WHERE f.user_id=u AND f.ledger_id=l.id LIMIT 1),l.task_id) AS job_id,NULL::timestamptz AS expires_at,NULL::text AS status,
    CASE WHEN EXISTS(SELECT 1 FROM public.financial_transactions f WHERE f.user_id=u AND f.ledger_id=l.id) THEN 'assignment charge'
    WHEN l.delta<0 THEN 'legacy manual generation' ELSE 'credits issued / adjustment' END AS category
   FROM public.credit_ledger l LEFT JOIN public.nova_tasks t ON t.id=l.task_id AND t.user_id=u
   WHERE l.user_id=u AND l.created_at BETWEEN start_date AND end_date AND (_project_id IS NULL OR coalesce(l.project_id,t.project_id)=_project_id)
   UNION ALL
   SELECT 'transaction:'||f.id::text,f.created_at,f.amount,f.explanation,f.project_id,f.job_id,NULL::timestamptz,f.status,f.transaction_type
   FROM public.financial_transactions f WHERE f.user_id=u AND f.ledger_id IS NULL AND f.created_at BETWEEN start_date AND end_date
    AND (_project_id IS NULL OR f.project_id=_project_id)
  ), candidates AS (
   SELECT * FROM history WHERE _before_time IS NULL OR (created_at,id)<(_before_time,_before_id)
   ORDER BY created_at DESC,id DESC LIMIT _page_size+1
  ), visible AS (SELECT * FROM candidates ORDER BY created_at DESC,id DESC LIMIT _page_size)
  SELECT coalesce((SELECT jsonb_agg(to_jsonb(v) ORDER BY v.created_at DESC,v.id DESC) FROM visible v),'[]'),
   (SELECT count(*)>_page_size FROM candidates) INTO result,more;
 ELSE
  WITH candidates AS (
   SELECT h.id::text AS id,h.created_at,h.amount,h.project_id,h.job_id,h.expires_at,h.status
   FROM public.assignment_credit_holds h WHERE h.user_id=u AND h.status IN ('reserved','reconciliation_required')
    AND (_project_id IS NULL OR h.project_id=_project_id)
    AND (_before_time IS NULL OR (h.created_at,h.id::text)<(_before_time,_before_id))
   ORDER BY h.created_at DESC,h.id::text DESC LIMIT _page_size+1
  ), visible AS (SELECT * FROM candidates ORDER BY created_at DESC,id DESC LIMIT _page_size)
  SELECT coalesce((SELECT jsonb_agg(to_jsonb(v) ORDER BY v.created_at DESC,v.id DESC) FROM visible v),'[]'),
   (SELECT count(*)>_page_size FROM candidates) INTO result,more;
 END IF;
 RETURN jsonb_build_object('rows',result,'has_more',more,'next_cursor',CASE WHEN more THEN jsonb_build_object('time',result->(_page_size-1)->>'created_at','id',result->(_page_size-1)->>'id') ELSE NULL END);
END $$;
REVOKE ALL ON FUNCTION public.financial_history_page(text,uuid,timestamptz,timestamptz,timestamptz,text,integer) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.financial_history_page(text,uuid,timestamptz,timestamptz,timestamptz,text,integer) TO authenticated,service_role;
COMMENT ON FUNCTION public.financial_history_page(text,uuid,timestamptz,timestamptz,timestamptz,text,integer) IS 'First-party owner-only financial history, stable timestamp/id pagination. Holds are current obligations irrespective of date filters.';
