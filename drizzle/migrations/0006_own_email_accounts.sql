ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_service_intent_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_service_intent_check CHECK (service_intent IS NULL OR service_intent IN ('provide','hire','job'));

CREATE TABLE public.account_details(
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  phone text NOT NULL DEFAULT '' CHECK (length(phone) <= 30),
  city text NOT NULL DEFAULT '' CHECK (length(city) <= 120),
  state text NOT NULL DEFAULT '' CHECK (length(state) <= 2),
  experience_level text CHECK (experience_level IS NULL OR experience_level IN ('iniciante','intermediario','avancado','especialista')),
  work_mode text CHECK (work_mode IS NULL OR work_mode IN ('remoto','presencial','hibrido')),
  hirer_type text CHECK (hirer_type IS NULL OR hirer_type IN ('pf','pj')),
  company_name text NOT NULL DEFAULT '' CHECK (length(company_name) <= 160),
  terms_accepted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.account_details TO authenticated;
GRANT ALL ON public.account_details TO service_role;
ALTER TABLE public.account_details ENABLE ROW LEVEL SECURITY;
CREATE POLICY account_details_owner_read ON public.account_details FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY account_details_owner_update ON public.account_details FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE FUNCTION public.handle_new_account() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE m jsonb := coalesce(NEW.raw_user_meta_data, '{}'::jsonb); intent text; skills text[];
BEGIN
  intent := CASE WHEN m->>'service_intent' IN ('provide','hire','job') THEN m->>'service_intent' END;
  SELECT coalesce(array_agg(left(trim(s), 80)) FILTER (WHERE trim(s) <> ''), '{}') INTO skills
    FROM (SELECT jsonb_array_elements_text(CASE WHEN jsonb_typeof(m->'skills') = 'array' THEN m->'skills' ELSE '[]'::jsonb END) s LIMIT 30) x;
  INSERT INTO public.profiles(id, name, title, location, skills, service_intent)
  VALUES (NEW.id, left(coalesce(m->>'full_name', ''), 100), left(coalesce(m->>'area', ''), 160),
          left(concat_ws(' - ', nullif(m->>'city', ''), nullif(m->>'state', '')), 120), skills, intent)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.account_details(user_id, phone, city, state, experience_level, work_mode, hirer_type, company_name, terms_accepted_at)
  VALUES (NEW.id, left(coalesce(m->>'phone', ''), 30), left(coalesce(m->>'city', ''), 120), left(upper(coalesce(m->>'state', '')), 2),
          CASE WHEN m->>'experience_level' IN ('iniciante','intermediario','avancado','especialista') THEN m->>'experience_level' END,
          CASE WHEN m->>'work_mode' IN ('remoto','presencial','hibrido') THEN m->>'work_mode' END,
          CASE WHEN m->>'hirer_type' IN ('pf','pj') THEN m->>'hirer_type' END,
          left(coalesce(m->>'company_name', ''), 160),
          CASE WHEN (m->>'terms_accepted')::text = 'true' THEN now() END)
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
EXCEPTION WHEN others THEN
  RETURN NEW;
END; $$;
REVOKE EXECUTE ON FUNCTION public.handle_new_account() FROM public, anon, authenticated;
CREATE TRIGGER on_auth_user_created_conecta AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_account();