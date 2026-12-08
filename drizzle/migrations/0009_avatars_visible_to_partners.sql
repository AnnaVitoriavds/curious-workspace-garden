CREATE OR REPLACE FUNCTION public.can_see_avatar(_path text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.avatar_path = _path AND (
      p.is_public OR p.id = auth.uid()
      OR EXISTS (SELECT 1 FROM public.professional_matches m
        WHERE (m.user_a = auth.uid() AND m.user_b = p.id) OR (m.user_b = auth.uid() AND m.user_a = p.id))
      OR EXISTS (SELECT 1 FROM public.proposals pr
        WHERE (pr.provider_id = auth.uid() AND pr.hirer_id = p.id) OR (pr.hirer_id = auth.uid() AND pr.provider_id = p.id))
    )
  )
$$;
REVOKE EXECUTE ON FUNCTION public.can_see_avatar(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.can_see_avatar(text) TO authenticated;
DROP POLICY IF EXISTS avatars_partner_read ON storage.objects;
CREATE POLICY avatars_partner_read ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'avatars' AND public.can_see_avatar(name));