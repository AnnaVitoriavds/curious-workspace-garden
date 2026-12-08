ALTER TABLE public.opportunities ADD COLUMN service_category text CHECK (service_category IS NULL OR service_category IN ('tecnologia','design','marketing','audiovisual','fotografia','engenharia','educacao','administrativo','traducao','consultoria','beleza','residenciais','assistencia','automotivos','eventos','redacao','redes_sociais','outros'));

CREATE TABLE public.proposals(
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  opportunity_id uuid NOT NULL REFERENCES public.opportunities(id) ON DELETE CASCADE,
  provider_id uuid NOT NULL,
  hirer_id uuid NOT NULL,
  amount numeric(12,2) NOT NULL CHECK (amount > 0 AND amount <= 10000000),
  delivery_days integer NOT NULL CHECK (delivery_days BETWEEN 1 AND 730),
  scope text NOT NULL CHECK (length(scope) BETWEEN 10 AND 4000),
  deliverables text NOT NULL CHECK (length(deliverables) BETWEEN 3 AND 2000),
  message text NOT NULL DEFAULT '' CHECK (length(message) <= 2000),
  status text NOT NULL DEFAULT 'sent' CHECK (status IN ('sent','accepted','declined','withdrawn')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (provider_id <> hirer_id)
);
GRANT SELECT ON public.proposals TO authenticated;
GRANT ALL ON public.proposals TO service_role;
ALTER TABLE public.proposals ENABLE ROW LEVEL SECURITY;
CREATE POLICY proposals_parties_read ON public.proposals FOR SELECT TO authenticated USING (auth.uid() IN (provider_id, hirer_id));
CREATE UNIQUE INDEX proposals_one_active ON public.proposals(opportunity_id, provider_id) WHERE status IN ('sent','accepted');
CREATE INDEX proposals_provider ON public.proposals(provider_id, created_at DESC);
CREATE INDEX proposals_hirer ON public.proposals(hirer_id, created_at DESC);

CREATE FUNCTION public.submit_proposal(_opportunity uuid, _amount numeric, _days integer, _scope text, _deliverables text, _message text DEFAULT '') RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE me uuid := auth.uid(); o public.opportunities; new_id uuid; recent integer;
BEGIN
  IF me IS NULL THEN RAISE EXCEPTION 'Entre para enviar propostas.'; END IF;
  SELECT * INTO o FROM public.opportunities WHERE id = _opportunity;
  IF o.id IS NULL OR o.status <> 'published' OR o.category NOT IN ('freelancer','servicos') THEN RAISE EXCEPTION 'Este projeto não está recebendo propostas.'; END IF;
  IF o.owner_id = me THEN RAISE EXCEPTION 'Você não pode enviar proposta para o próprio projeto.'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = me AND length(name) >= 2) THEN RAISE EXCEPTION 'Complete seu perfil antes de enviar propostas.'; END IF;
  IF EXISTS (SELECT 1 FROM public.proposals WHERE opportunity_id = _opportunity AND provider_id = me AND status IN ('sent','accepted')) THEN RAISE EXCEPTION 'Você já tem uma proposta ativa neste projeto.'; END IF;
  SELECT count(*) INTO recent FROM public.proposals WHERE provider_id = me AND created_at > now() - interval '1 hour';
  IF recent >= 20 THEN RAISE EXCEPTION 'Muitas propostas em pouco tempo. Tente novamente mais tarde.'; END IF;
  INSERT INTO public.proposals(opportunity_id, provider_id, hirer_id, amount, delivery_days, scope, deliverables, message)
  VALUES (_opportunity, me, o.owner_id, round(_amount, 2), _days, trim(_scope), trim(_deliverables), trim(coalesce(_message, '')))
  RETURNING id INTO new_id;
  RETURN new_id;
END; $$;

CREATE FUNCTION public.respond_proposal(_proposal uuid, _action text) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE me uuid := auth.uid(); p public.proposals; next_status text;
BEGIN
  IF me IS NULL THEN RAISE EXCEPTION 'Entre para continuar.'; END IF;
  SELECT * INTO p FROM public.proposals WHERE id = _proposal FOR UPDATE;
  IF p.id IS NULL OR me NOT IN (p.provider_id, p.hirer_id) THEN RAISE EXCEPTION 'Proposta não encontrada.'; END IF;
  IF p.status <> 'sent' THEN RAISE EXCEPTION 'Esta proposta já foi respondida.'; END IF;
  IF _action IN ('accept','decline') AND me = p.hirer_id THEN next_status := CASE WHEN _action = 'accept' THEN 'accepted' ELSE 'declined' END;
  ELSIF _action = 'withdraw' AND me = p.provider_id THEN next_status := 'withdrawn';
  ELSE RAISE EXCEPTION 'Ação não permitida.'; END IF;
  UPDATE public.proposals SET status = next_status, updated_at = now() WHERE id = p.id;
  RETURN next_status;
END; $$;

REVOKE EXECUTE ON FUNCTION public.submit_proposal(uuid, numeric, integer, text, text, text) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.respond_proposal(uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.submit_proposal(uuid, numeric, integer, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.respond_proposal(uuid, text) TO authenticated;