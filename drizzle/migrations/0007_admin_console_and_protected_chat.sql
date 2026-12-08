CREATE TABLE public.admin_staff (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  staff_role text NOT NULL CHECK (staff_role IN ('super_admin','admin','financeiro','marketing','suporte','moderador','cursos','dados','operacoes')),
  job_title text NOT NULL DEFAULT '' CHECK (length(job_title) <= 120),
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.admin_staff TO authenticated;
GRANT ALL ON public.admin_staff TO service_role;
ALTER TABLE public.admin_staff ENABLE ROW LEVEL SECURITY;
CREATE POLICY staff_own_read ON public.admin_staff FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE TABLE public.account_status (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended','banned')),
  verification text NOT NULL DEFAULT 'none' CHECK (verification IN ('none','verified')),
  reason text NOT NULL DEFAULT '' CHECK (length(reason) <= 500),
  updated_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.account_status TO authenticated;
GRANT ALL ON public.account_status TO service_role;
ALTER TABLE public.account_status ENABLE ROW LEVEL SECURITY;
CREATE POLICY account_status_own_read ON public.account_status FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE TABLE public.admin_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid NOT NULL,
  action text NOT NULL,
  target_user uuid,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.admin_audit_logs TO service_role;
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;
CREATE INDEX admin_audit_logs_created_idx ON public.admin_audit_logs(created_at DESC);

CREATE TABLE public.moderation_incidents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  match_id uuid REFERENCES public.professional_matches(id),
  client_key uuid,
  reason text NOT NULL,
  content text NOT NULL,
  warning_level text NOT NULL CHECK (warning_level IN ('orientacao','advertencia','revisao')),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','appealed','confirmed','dismissed')),
  appeal text NOT NULL DEFAULT '',
  decision_note text NOT NULL DEFAULT '',
  reviewed_by uuid,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, client_key)
);
GRANT SELECT ON public.moderation_incidents TO authenticated;
GRANT ALL ON public.moderation_incidents TO service_role;
ALTER TABLE public.moderation_incidents ENABLE ROW LEVEL SECURITY;
CREATE POLICY incidents_own_read ON public.moderation_incidents FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE INDEX moderation_incidents_user_idx ON public.moderation_incidents(user_id, created_at DESC);

-- Master account: only an existing, e-mail-confirmed account receives the role.
INSERT INTO public.admin_staff(user_id, staff_role, job_title)
SELECT u.id, 'super_admin', 'CEO e Super Administradora Master'
FROM auth.users u JOIN public.profiles p ON p.id = u.id
WHERE lower(u.email) = 'annavitoriavianad@gmail.com' AND u.email_confirmed_at IS NOT NULL
ON CONFLICT (user_id) DO NOTHING;
INSERT INTO public.user_roles(user_id, role)
SELECT u.id, 'admin' FROM auth.users u
WHERE lower(u.email) = 'annavitoriavianad@gmail.com' AND u.email_confirmed_at IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = u.id AND r.role = 'admin');

CREATE OR REPLACE FUNCTION public.require_staff(_allowed text[])
RETURNS text LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE r text;
BEGIN
  SELECT staff_role INTO r FROM public.admin_staff WHERE user_id = auth.uid();
  IF r IS NULL OR NOT (r = 'super_admin' OR r = ANY(coalesce(_allowed, ARRAY[]::text[]))) THEN
    RAISE EXCEPTION 'Acesso restrito à equipe administrativa autorizada.';
  END IF;
  IF coalesce(auth.jwt()->>'aal', 'aal1') <> 'aal2' THEN
    RAISE EXCEPTION 'Confirme o segundo fator de autenticação para continuar.';
  END IF;
  RETURN r;
END; $$;

CREATE OR REPLACE FUNCTION public.block_restricted_accounts()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE uid uuid := (to_jsonb(NEW)->>TG_ARGV[0])::uuid;
BEGIN
  IF EXISTS (SELECT 1 FROM public.account_status WHERE user_id = uid AND status <> 'active') THEN
    RAISE EXCEPTION 'Sua conta está suspensa. Fale com o suporte da CONECTA IA.';
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER restrict_suspended BEFORE INSERT ON public.connection_actions FOR EACH ROW EXECUTE FUNCTION public.block_restricted_accounts('actor_id');
CREATE TRIGGER restrict_suspended BEFORE INSERT ON public.connection_messages FOR EACH ROW EXECUTE FUNCTION public.block_restricted_accounts('sender_id');
CREATE TRIGGER restrict_suspended BEFORE INSERT ON public.proposals FOR EACH ROW EXECUTE FUNCTION public.block_restricted_accounts('provider_id');
CREATE TRIGGER restrict_suspended BEFORE INSERT ON public.opportunities FOR EACH ROW EXECUTE FUNCTION public.block_restricted_accounts('owner_id');
CREATE TRIGGER restrict_suspended BEFORE INSERT ON public.professional_interests FOR EACH ROW EXECUTE FUNCTION public.block_restricted_accounts('user_id');

-- Returns a reason code when a message tries to move a negotiation or payment off the platform.
CREATE OR REPLACE FUNCTION public.detect_external_contact(_content text)
RETURNS text LANGUAGE plpgsql IMMUTABLE SET search_path TO 'public' AS $$
DECLARE
  t text; t2 text; d text; compact text; i int;
  w text[] := ARRAY['zero','um','uma','dois','duas','tres','quatro','cinco','seis','sete','oito','nove'];
  v text[] := ARRAY['0','1','1','2','2','3','4','5','6','7','8','9'];
  channel text := '\m(whats\w*|wats\w*|wpp|zap|zapzap|telegram|tg|insta|instagram|ig|face|facebook|fb|discord|skype|signal|direct|dm|inbox|privado)\M';
BEGIN
  t := translate(lower(coalesce(_content, '')), 'áàâãäéèêëíìîïóòôõöúùûüç', 'aaaaaeeeeiiiiooooouuuuc');
  t2 := regexp_replace(t, '\s*(\(ponto\)|\[ponto\]|\(dot\)|\[dot\])\s*|\s+(ponto|dot)\s+', '.', 'g');
  t2 := regexp_replace(t2, '\s*(\(arroba\)|\[arroba\]|\(at\)|\[at\])\s*|\s+arroba\s+', '@', 'g');
  compact := regexp_replace(t, '[^a-z0-9]', '', 'g');

  IF t2 ~ '[a-z0-9._%+-]+\s*@\s*[a-z0-9-]+\s*\.\s*[a-z]{2,}'
     OR compact ~ '(gmail|hotmail|outlook|yahoo|icloud|bol|uol)(pontocom|dotcom|combr)'
     OR compact ~ 'arroba(gmail|hotmail|outlook|yahoo|icloud)' THEN
    RETURN 'email';
  END IF;
  IF t2 ~ '(wa\.me|whatsapp\.com|t\.me/|telegram\.(me|org)|instagram\.com|instagr\.am|fb\.(com|me)|facebook\.com|m\.me/|discord\.(gg|com)|skype\.com|linktr\.ee|bit\.ly|tinyurl|cutt\.ly|is\.gd|goo\.gl|shorturl|rebrand\.ly|ow\.ly|encurtador|paypal\.(me|com)|picpay\.me|pag\.ae|mpago\.la|nubank\.com|pagseguro)'
     OR compact ~ '(chatwhatsapp|apiwhatsapp|linktree)' THEN
    RETURN 'link';
  END IF;
  IF t ~ '(^|\s)@[a-z0-9._]{3,}' THEN
    RETURN 'handle';
  END IF;
  d := t;
  FOR i IN 1..array_length(w, 1) LOOP
    d := regexp_replace(d, '\m' || w[i] || '\M', v[i], 'g');
  END LOOP;
  d := regexp_replace(d, '(\d)[\s.()/+_*-]+(?=\d)', '\1', 'g');
  IF d ~ '\d{10,}' OR t ~ '\m\d{4,5}-\d{4}\M' THEN
    RETURN 'phone';
  END IF;
  IF t ~ '(pag|negoci|fech|acert|combin|resolv|faz|fazer|trat)\w*\s+(\w+\s+){0,2}por\s+fora'
     OR t ~ 'fora\s+d[ao]\s+(plataforma|conecta|site|app|aplicativo)'
     OR t ~ '(sem|evitar|fugir\s+da|pular)\s+(a\s+)?taxa'
     OR t ~ 'chave\s+pix|\mpix\M\s*(:|=|\d)|(passa|manda|envia|faz|faca|paga)\w*\s+(um\s+|o\s+|seu\s+|teu\s+)?pix'
     OR t ~ '(dados|conta|deposito|transferencia)\s+bancari|conta\s+(corrente|poupanca)|\magencia\M\s*\d' THEN
    RETURN 'payment';
  END IF;
  IF t ~ '(meu|minha|seu|sua|teu|tua)\s+(numero|contato|zap|whats\w*|wpp|insta|instagram|telegram|celular|telefone|fone|email|e-mail|discord|skype|face|facebook)\M'
     OR (t ~ '((me|te)\s+(chama|chame|chamar|add|adiciona|adicione|segue|siga|procura|procure|liga|ligue|ligar|manda|mande|passa|passe)|chama\s+(no|na|la)|fala\s+comigo|(no|pelo|via|por)\s+(zap|whats\w*|wpp|telegram|insta|instagram|direct|dm|privado|inbox|discord|skype))'
         AND (t ~ channel OR compact ~ '(whatsapp|whatsap|watsap|telegram|instagram|discord)')) THEN
    RETURN 'channel';
  END IF;
  RETURN NULL;
END; $$;

CREATE OR REPLACE FUNCTION public.send_protected_message(_match uuid, _content text, _client_key uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE me uuid := auth.uid(); m public.professional_matches; reason text; prior int; lvl text; inc public.moderation_incidents;
BEGIN
  IF me IS NULL OR _client_key IS NULL THEN RAISE EXCEPTION 'Mensagem inválida.'; END IF;
  SELECT * INTO m FROM public.professional_matches WHERE id = _match AND me IN (user_a, user_b);
  IF m.id IS NULL THEN RAISE EXCEPTION 'Conversa não autorizada.'; END IF;
  IF m.mode IN ('freelancer','servicos') THEN
    reason := public.detect_external_contact(_content);
    IF reason IS NOT NULL THEN
      SELECT * INTO inc FROM public.moderation_incidents WHERE user_id = me AND client_key = _client_key;
      IF inc.id IS NULL THEN
        PERFORM pg_advisory_xact_lock(hashtext('moderation' || me::text));
        SELECT count(*) INTO prior FROM public.moderation_incidents
          WHERE user_id = me AND status <> 'dismissed' AND created_at > now() - interval '90 days';
        lvl := CASE WHEN prior = 0 THEN 'orientacao' WHEN prior = 1 THEN 'advertencia' ELSE 'revisao' END;
        INSERT INTO public.moderation_incidents(user_id, match_id, client_key, reason, content, warning_level)
        VALUES (me, _match, _client_key, reason, left(trim(_content), 4000), lvl) RETURNING * INTO inc;
      END IF;
      RETURN jsonb_build_object('blocked', true, 'reason', inc.reason, 'level', inc.warning_level, 'incidentId', inc.id);
    END IF;
  END IF;
  RETURN jsonb_build_object('blocked', false, 'id', public.send_connection_message(_match, _content, _client_key));
END; $$;
REVOKE EXECUTE ON FUNCTION public.send_connection_message(uuid, text, uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.appeal_moderation_incident(_incident uuid, _text text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF auth.uid() IS NULL OR length(trim(coalesce(_text, ''))) NOT BETWEEN 10 AND 1000 THEN
    RAISE EXCEPTION 'Explique a contestação em pelo menos 10 caracteres.';
  END IF;
  UPDATE public.moderation_incidents SET status = 'appealed', appeal = trim(_text)
  WHERE id = _incident AND user_id = auth.uid() AND status IN ('open','confirmed');
  IF NOT FOUND THEN RAISE EXCEPTION 'Ocorrência não encontrada ou já analisada.'; END IF;
END; $$;

CREATE OR REPLACE FUNCTION public.admin_log_access()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  PERFORM public.require_staff(ARRAY['admin','financeiro','marketing','suporte','moderador','cursos','dados','operacoes']);
  INSERT INTO public.admin_audit_logs(actor_id, action) VALUES (auth.uid(), 'admin.access');
END; $$;

CREATE OR REPLACE FUNCTION public.admin_overview(_days integer DEFAULT 30)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE d int := greatest(1, least(coalesce(_days, 30), 3650)); since timestamptz; r jsonb;
BEGIN
  PERFORM public.require_staff(ARRAY['admin','financeiro','marketing','dados','operacoes']);
  since := now() - make_interval(days => d);
  SELECT jsonb_build_object(
    'users', (SELECT count(*) FROM public.profiles),
    'usersToday', (SELECT count(*) FROM public.profiles WHERE created_at >= date_trunc('day', now())),
    'usersPeriod', (SELECT count(*) FROM public.profiles WHERE created_at >= since),
    'activeUsers', (SELECT count(*) FROM auth.users WHERE last_sign_in_at >= since),
    'retentionBase', (SELECT count(*) FROM auth.users WHERE created_at < since),
    'retained', (SELECT count(*) FROM auth.users WHERE created_at < since AND last_sign_in_at >= since),
    'providers', (SELECT count(*) FROM public.profiles WHERE service_intent = 'provide'),
    'hirers', (SELECT count(*) FROM public.profiles WHERE service_intent = 'hire'),
    'candidates', (SELECT count(*) FROM public.profiles WHERE service_intent = 'job'),
    'noIntent', (SELECT count(*) FROM public.profiles WHERE service_intent IS NULL),
    'companies', (SELECT count(*) FROM public.account_details WHERE hirer_type = 'pj'),
    'publicProfiles', (SELECT count(*) FROM public.profiles WHERE is_public),
    'opportunities', (SELECT coalesce(jsonb_object_agg(category, c), '{}'::jsonb) FROM (SELECT category, count(*) c FROM public.opportunities WHERE status = 'published' GROUP BY category) x),
    'opportunitiesPeriod', (SELECT count(*) FROM public.opportunities WHERE created_at >= since),
    'proposals', (SELECT coalesce(jsonb_object_agg(status, c), '{}'::jsonb) FROM (SELECT status, count(*) c FROM public.proposals GROUP BY status) x),
    'proposalsPeriod', (SELECT count(*) FROM public.proposals WHERE created_at >= since),
    'acceptedAmounts', (SELECT coalesce(jsonb_agg(amount), '[]'::jsonb) FROM (SELECT amount FROM public.proposals WHERE status = 'accepted' ORDER BY updated_at DESC LIMIT 5000) x),
    'matches', (SELECT count(*) FROM public.professional_matches),
    'activeMatches', (SELECT count(*) FROM public.professional_matches WHERE status = 'active'),
    'matchesPeriod', (SELECT count(*) FROM public.professional_matches WHERE created_at >= since),
    'messagesPeriod', (SELECT count(*) FROM public.connection_messages WHERE created_at >= since),
    'superMatchesPeriod', (SELECT count(*) FROM public.super_match_usage WHERE created_at >= since),
    'aiRequestsPeriod', (SELECT count(*) FROM public.ai_usage_logs WHERE created_at >= since),
    'aiCreditsPeriod', (SELECT coalesce(sum(estimated_credits), 0) FROM public.ai_usage_logs WHERE created_at >= since),
    'openIncidents', (SELECT count(*) FROM public.moderation_incidents WHERE status IN ('open','appealed')),
    'incidentsPeriod', (SELECT count(*) FROM public.moderation_incidents WHERE created_at >= since),
    'restrictedAccounts', (SELECT count(*) FROM public.account_status WHERE status <> 'active'),
    'states', (SELECT coalesce(jsonb_agg(jsonb_build_object('state', state, 'count', c) ORDER BY c DESC), '[]'::jsonb) FROM (SELECT state, count(*) c FROM public.account_details WHERE state <> '' GROUP BY state) x),
    'series', (SELECT jsonb_agg(jsonb_build_object(
        'day', g::date,
        'users', (SELECT count(*) FROM public.profiles p WHERE p.created_at >= g AND p.created_at < g + interval '1 day'),
        'opportunities', (SELECT count(*) FROM public.opportunities o WHERE o.created_at >= g AND o.created_at < g + interval '1 day'),
        'proposals', (SELECT count(*) FROM public.proposals pr WHERE pr.created_at >= g AND pr.created_at < g + interval '1 day'),
        'matches', (SELECT count(*) FROM public.professional_matches pm WHERE pm.created_at >= g AND pm.created_at < g + interval '1 day')
      ) ORDER BY g)
      FROM generate_series(date_trunc('day', now()) - make_interval(days => least(d, 366) - 1), date_trunc('day', now()), interval '1 day') g)
  ) INTO r;
  RETURN r;
END; $$;

CREATE OR REPLACE FUNCTION public.admin_list_users(_search text DEFAULT '', _intent text DEFAULT NULL, _status text DEFAULT NULL, _limit integer DEFAULT 25, _offset integer DEFAULT 0)
RETURNS TABLE(id uuid, name text, email text, title text, location text, service_intent text, is_public boolean, created_at timestamptz, last_sign_in_at timestamptz, status text, verification text, staff_role text, total bigint)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
#variable_conflict use_column
DECLARE q text := '%' || replace(replace(lower(trim(coalesce(_search, ''))), '%', ''), '_', '') || '%';
BEGIN
  PERFORM public.require_staff(ARRAY['admin','suporte','moderador','operacoes']);
  RETURN QUERY
  SELECT p.id, p.name, u.email::text, p.title, p.location, p.service_intent, p.is_public, p.created_at, u.last_sign_in_at,
         coalesce(s.status, 'active'), coalesce(s.verification, 'none'), st.staff_role, count(*) OVER ()
  FROM public.profiles p
  JOIN auth.users u ON u.id = p.id
  LEFT JOIN public.account_status s ON s.user_id = p.id
  LEFT JOIN public.admin_staff st ON st.user_id = p.id
  WHERE (lower(p.name) LIKE q OR lower(coalesce(u.email, '')) LIKE q OR lower(p.title) LIKE q OR lower(p.location) LIKE q)
    AND (coalesce(_intent, '') = '' OR (_intent = 'none' AND p.service_intent IS NULL) OR p.service_intent = _intent)
    AND (coalesce(_status, '') = '' OR coalesce(s.status, 'active') = _status)
  ORDER BY p.created_at DESC
  LIMIT least(greatest(coalesce(_limit, 25), 1), 100) OFFSET greatest(coalesce(_offset, 0), 0);
END; $$;

CREATE OR REPLACE FUNCTION public.admin_set_account_status(_user uuid, _status text, _reason text DEFAULT '')
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE r text := public.require_staff(ARRAY['admin','moderador']); target text;
BEGIN
  IF _status NOT IN ('active','suspended','banned') THEN RAISE EXCEPTION 'Situação inválida.'; END IF;
  IF _user = auth.uid() THEN RAISE EXCEPTION 'Você não pode alterar a própria conta.'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = _user) THEN RAISE EXCEPTION 'Usuário não encontrado.'; END IF;
  SELECT staff_role INTO target FROM public.admin_staff WHERE user_id = _user;
  IF target = 'super_admin' OR (target IS NOT NULL AND r <> 'super_admin') THEN
    RAISE EXCEPTION 'Somente a Super Administradora altera contas da equipe.';
  END IF;
  IF _status <> 'active' AND length(trim(coalesce(_reason, ''))) < 5 THEN RAISE EXCEPTION 'Informe o motivo.'; END IF;
  INSERT INTO public.account_status(user_id, status, reason, updated_by, updated_at)
  VALUES (_user, _status, left(trim(coalesce(_reason, '')), 500), auth.uid(), now())
  ON CONFLICT (user_id) DO UPDATE SET status = excluded.status, reason = excluded.reason, updated_by = excluded.updated_by, updated_at = now();
  IF _status = 'banned' THEN UPDATE public.profiles SET is_public = false WHERE id = _user; END IF;
  INSERT INTO public.admin_audit_logs(actor_id, action, target_user, details)
  VALUES (auth.uid(), 'account.' || _status, _user, jsonb_build_object('reason', left(trim(coalesce(_reason, '')), 500)));
END; $$;

CREATE OR REPLACE FUNCTION public.admin_set_verification(_user uuid, _verified boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  PERFORM public.require_staff(ARRAY['admin','suporte','moderador']);
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = _user) THEN RAISE EXCEPTION 'Usuário não encontrado.'; END IF;
  INSERT INTO public.account_status(user_id, verification, updated_by, updated_at)
  VALUES (_user, CASE WHEN _verified THEN 'verified' ELSE 'none' END, auth.uid(), now())
  ON CONFLICT (user_id) DO UPDATE SET verification = excluded.verification, updated_by = excluded.updated_by, updated_at = now();
  INSERT INTO public.admin_audit_logs(actor_id, action, target_user)
  VALUES (auth.uid(), CASE WHEN _verified THEN 'account.verified' ELSE 'account.unverified' END, _user);
END; $$;

CREATE OR REPLACE FUNCTION public.admin_set_staff_role(_user uuid, _role text, _title text DEFAULT '')
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  PERFORM public.require_staff(ARRAY[]::text[]);
  IF _user = auth.uid() THEN RAISE EXCEPTION 'Você não pode alterar o próprio cargo.'; END IF;
  IF _role = 'super_admin' THEN RAISE EXCEPTION 'O cargo de Super Administradora não pode ser atribuído pelo painel.'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = _user) THEN RAISE EXCEPTION 'Usuário não encontrado.'; END IF;
  IF coalesce(_role, '') = '' THEN
    DELETE FROM public.admin_staff WHERE user_id = _user AND staff_role <> 'super_admin';
  ELSE
    IF _role NOT IN ('admin','financeiro','marketing','suporte','moderador','cursos','dados','operacoes') THEN RAISE EXCEPTION 'Cargo inválido.'; END IF;
    INSERT INTO public.admin_staff(user_id, staff_role, job_title, created_by)
    VALUES (_user, _role, left(trim(coalesce(_title, '')), 120), auth.uid())
    ON CONFLICT (user_id) DO UPDATE SET staff_role = excluded.staff_role, job_title = excluded.job_title
    WHERE public.admin_staff.staff_role <> 'super_admin';
  END IF;
  INSERT INTO public.admin_audit_logs(actor_id, action, target_user, details)
  VALUES (auth.uid(), 'staff.role', _user, jsonb_build_object('role', coalesce(_role, '')));
END; $$;

CREATE OR REPLACE FUNCTION public.admin_list_staff()
RETURNS TABLE(user_id uuid, name text, email text, staff_role text, job_title text, created_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
#variable_conflict use_column
BEGIN
  PERFORM public.require_staff(ARRAY['admin']);
  RETURN QUERY SELECT s.user_id, p.name, u.email::text, s.staff_role, s.job_title, s.created_at
  FROM public.admin_staff s JOIN public.profiles p ON p.id = s.user_id JOIN auth.users u ON u.id = s.user_id
  ORDER BY (s.staff_role = 'super_admin') DESC, s.created_at;
END; $$;

CREATE OR REPLACE FUNCTION public.admin_log_password_reset(_user uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  PERFORM public.require_staff(ARRAY['admin','suporte']);
  INSERT INTO public.admin_audit_logs(actor_id, action, target_user) VALUES (auth.uid(), 'account.password_reset_sent', _user);
END; $$;

CREATE OR REPLACE FUNCTION public.admin_list_incidents(_status text DEFAULT NULL)
RETURNS TABLE(id uuid, user_id uuid, user_name text, mode text, reason text, content text, warning_level text, status text, appeal text, decision_note text, created_at timestamptz, user_incidents bigint)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
#variable_conflict use_column
BEGIN
  PERFORM public.require_staff(ARRAY['admin','moderador']);
  RETURN QUERY SELECT i.id, i.user_id, p.name, m.mode, i.reason, i.content, i.warning_level, i.status, i.appeal, i.decision_note, i.created_at,
    (SELECT count(*) FROM public.moderation_incidents x WHERE x.user_id = i.user_id)
  FROM public.moderation_incidents i
  LEFT JOIN public.profiles p ON p.id = i.user_id
  LEFT JOIN public.professional_matches m ON m.id = i.match_id
  WHERE coalesce(_status, '') = '' OR i.status = _status
  ORDER BY (i.status IN ('open','appealed')) DESC, i.created_at DESC
  LIMIT 200;
END; $$;

CREATE OR REPLACE FUNCTION public.admin_review_incident(_incident uuid, _decision text, _note text DEFAULT '')
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE target uuid;
BEGIN
  PERFORM public.require_staff(ARRAY['admin','moderador']);
  IF _decision NOT IN ('confirmed','dismissed') THEN RAISE EXCEPTION 'Decisão inválida.'; END IF;
  UPDATE public.moderation_incidents SET status = _decision, decision_note = left(trim(coalesce(_note, '')), 1000), reviewed_by = auth.uid(), reviewed_at = now()
  WHERE id = _incident RETURNING user_id INTO target;
  IF target IS NULL THEN RAISE EXCEPTION 'Ocorrência não encontrada.'; END IF;
  INSERT INTO public.admin_audit_logs(actor_id, action, target_user, details)
  VALUES (auth.uid(), 'moderation.' || _decision, target, jsonb_build_object('incident', _incident));
END; $$;

CREATE OR REPLACE FUNCTION public.admin_audit_log(_limit integer DEFAULT 100)
RETURNS TABLE(id uuid, actor_name text, action text, target_name text, details jsonb, created_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
#variable_conflict use_column
BEGIN
  PERFORM public.require_staff(ARRAY['admin']);
  RETURN QUERY SELECT l.id, a.name, l.action, t.name, l.details, l.created_at
  FROM public.admin_audit_logs l
  LEFT JOIN public.profiles a ON a.id = l.actor_id
  LEFT JOIN public.profiles t ON t.id = l.target_user
  ORDER BY l.created_at DESC
  LIMIT least(greatest(coalesce(_limit, 100), 1), 500);
END; $$;