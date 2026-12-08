CREATE OR REPLACE FUNCTION public.require_staff(_allowed text[])
RETURNS text LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE r text;
BEGIN
  SELECT staff_role INTO r FROM public.admin_staff WHERE user_id = auth.uid();
  IF r IS NULL OR NOT (r = 'super_admin' OR r = ANY(coalesce(_allowed, ARRAY[]::text[]))) THEN
    RAISE EXCEPTION 'Acesso restrito à equipe administrativa autorizada.';
  END IF;
  IF coalesce(auth.jwt()->>'aal', 'aal1') <> 'aal2'
     AND EXISTS (SELECT 1 FROM auth.mfa_factors WHERE user_id = auth.uid() AND status = 'verified') THEN
    RAISE EXCEPTION 'Confirme o segundo fator de autenticação para continuar.';
  END IF;
  RETURN r;
END; $$;