CREATE OR REPLACE FUNCTION public.pending_terms()
RETURNS TABLE (id uuid, audience text, version integer, title text, summary text, body text, published_at timestamptz, previously_accepted integer)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE aud text; cur public.terms_documents; needed integer; last_ok integer;
BEGIN
  IF auth.uid() IS NULL THEN RETURN; END IF;
  SELECT u.raw_user_meta_data->>'service_intent' INTO aud FROM auth.users u WHERE u.id = auth.uid();
  IF aud IS NULL THEN SELECT p.service_intent INTO aud FROM public.profiles p WHERE p.id = auth.uid(); END IF;
  IF aud IS NULL OR aud NOT IN ('provide','hire','job') THEN RETURN; END IF;
  SELECT * INTO cur FROM public.terms_documents d WHERE d.audience = aud AND d.status = 'published';
  IF cur.id IS NULL THEN RETURN; END IF;
  SELECT max(d.version) INTO needed FROM public.terms_documents d
    WHERE d.audience = aud AND d.status IN ('published','retired') AND (d.requires_reacceptance OR d.version = 1);
  SELECT max(a.version) INTO last_ok FROM public.terms_acceptances a WHERE a.user_id = auth.uid() AND a.audience = aud;
  IF last_ok IS NOT NULL AND last_ok >= coalesce(needed, 1) THEN RETURN; END IF;
  RETURN QUERY SELECT cur.id, cur.audience, cur.version, cur.title, cur.summary, cur.body, cur.published_at, last_ok;
END; $$;
REVOKE ALL ON FUNCTION public.pending_terms() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.pending_terms() TO authenticated;