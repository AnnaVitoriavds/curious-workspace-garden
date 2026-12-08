CREATE TABLE public.fee_brackets (
  position integer PRIMARY KEY CHECK (position BETWEEN 1 AND 10),
  up_to numeric(12,2) CHECK (up_to IS NULL OR up_to > 0),
  rate numeric(5,2) NOT NULL CHECK (rate >= 0 AND rate <= 30),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.fee_brackets TO anon, authenticated;
GRANT ALL ON public.fee_brackets TO service_role;
ALTER TABLE public.fee_brackets ENABLE ROW LEVEL SECURITY;
CREATE POLICY fee_brackets_public_read ON public.fee_brackets FOR SELECT TO anon, authenticated USING (true);
INSERT INTO public.fee_brackets(position, up_to, rate) VALUES (1, 500, 5), (2, 2000, 10), (3, 10000, 20), (4, NULL, 30);

CREATE OR REPLACE FUNCTION public.hirer_fee_rate(_amount numeric)
RETURNS numeric LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT coalesce((SELECT rate FROM public.fee_brackets WHERE up_to IS NULL OR _amount <= up_to ORDER BY position LIMIT 1), 30);
$$;
GRANT EXECUTE ON FUNCTION public.hirer_fee_rate(numeric) TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.admin_set_fee_brackets(_brackets jsonb)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE n int; i int; prev numeric := 0; item jsonb; lim numeric; r numeric; before jsonb;
BEGIN
  PERFORM public.require_staff(ARRAY['admin','financeiro']);
  IF jsonb_typeof(_brackets) <> 'array' THEN RAISE EXCEPTION 'Envie a lista de faixas.'; END IF;
  n := jsonb_array_length(_brackets);
  IF n < 1 OR n > 10 THEN RAISE EXCEPTION 'Use de 1 a 10 faixas.'; END IF;
  FOR i IN 0..n-1 LOOP
    item := _brackets->i;
    r := (item->>'rate')::numeric;
    lim := nullif(item->>'up_to', '')::numeric;
    IF r IS NULL OR r < 0 OR r > 30 THEN RAISE EXCEPTION 'Cada taxa deve ficar entre 0%% e 30%%.'; END IF;
    IF i < n-1 THEN
      IF lim IS NULL OR lim <= prev THEN RAISE EXCEPTION 'Os limites das faixas devem ser crescentes.'; END IF;
      prev := lim;
    ELSIF lim IS NOT NULL THEN RAISE EXCEPTION 'A última faixa vale para qualquer valor acima e não tem limite.'; END IF;
  END LOOP;
  SELECT coalesce(jsonb_agg(jsonb_build_object('up_to', up_to, 'rate', rate) ORDER BY position), '[]') INTO before FROM public.fee_brackets;
  DELETE FROM public.fee_brackets WHERE position > 0;
  FOR i IN 0..n-1 LOOP
    item := _brackets->i;
    INSERT INTO public.fee_brackets(position, up_to, rate)
    VALUES (i+1, CASE WHEN i < n-1 THEN round((item->>'up_to')::numeric, 2) END, round((item->>'rate')::numeric, 2));
  END LOOP;
  INSERT INTO public.admin_audit_logs(actor_id, action, details)
  VALUES (auth.uid(), 'fees.update', jsonb_build_object('before', before, 'after', _brackets));
END; $$;
REVOKE ALL ON FUNCTION public.admin_set_fee_brackets(jsonb) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_fee_brackets(jsonb) TO authenticated;

CREATE TABLE public.contracts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  proposal_id uuid NOT NULL UNIQUE REFERENCES public.proposals(id) ON DELETE RESTRICT,
  opportunity_id uuid NOT NULL,
  hirer_id uuid NOT NULL,
  provider_id uuid NOT NULL,
  title text NOT NULL,
  scope text NOT NULL,
  deliverables text NOT NULL,
  delivery_days integer NOT NULL,
  service_amount numeric(12,2) NOT NULL CHECK (service_amount > 0),
  fee_rate numeric(5,2) NOT NULL,
  fee_amount numeric(12,2) NOT NULL,
  hirer_total numeric(12,2) NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','active','cancelled')),
  hirer_accepted_at timestamptz,
  provider_accepted_at timestamptz,
  cancelled_at timestamptz,
  cancelled_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (hirer_id <> provider_id),
  CHECK (hirer_total = service_amount + fee_amount)
);
GRANT SELECT ON public.contracts TO authenticated;
GRANT ALL ON public.contracts TO service_role;
ALTER TABLE public.contracts ENABLE ROW LEVEL SECURITY;
CREATE POLICY contracts_parties_read ON public.contracts FOR SELECT TO authenticated USING (auth.uid() IN (hirer_id, provider_id));
CREATE INDEX contracts_hirer ON public.contracts(hirer_id, created_at DESC);
CREATE INDEX contracts_provider ON public.contracts(provider_id, created_at DESC);
CREATE TRIGGER restrict_suspended BEFORE INSERT ON public.contracts FOR EACH ROW EXECUTE FUNCTION public.block_restricted_accounts('hirer_id');

CREATE OR REPLACE FUNCTION public.create_contract(_proposal uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE me uuid := auth.uid(); p public.proposals; t text; r numeric; f numeric; new_id uuid;
BEGIN
  IF me IS NULL THEN RAISE EXCEPTION 'Entre para continuar.'; END IF;
  SELECT * INTO p FROM public.proposals WHERE id = _proposal FOR UPDATE;
  IF p.id IS NULL OR me NOT IN (p.hirer_id, p.provider_id) THEN RAISE EXCEPTION 'Proposta não encontrada.'; END IF;
  IF me <> p.hirer_id THEN RAISE EXCEPTION 'Só quem contrata pode gerar o contrato.'; END IF;
  IF p.status <> 'accepted' THEN RAISE EXCEPTION 'Aceite a proposta antes de gerar o contrato.'; END IF;
  SELECT id INTO new_id FROM public.contracts WHERE proposal_id = p.id;
  IF new_id IS NOT NULL THEN RETURN new_id; END IF;
  SELECT title INTO t FROM public.opportunities WHERE id = p.opportunity_id;
  r := public.hirer_fee_rate(p.amount);
  f := round(p.amount * r / 100, 2);
  INSERT INTO public.contracts(proposal_id, opportunity_id, hirer_id, provider_id, title, scope, deliverables, delivery_days, service_amount, fee_rate, fee_amount, hirer_total)
  VALUES (p.id, p.opportunity_id, p.hirer_id, p.provider_id, coalesce(t, 'Projeto'), p.scope, p.deliverables, p.delivery_days, p.amount, r, f, p.amount + f)
  RETURNING id INTO new_id;
  RETURN new_id;
END; $$;

CREATE OR REPLACE FUNCTION public.respond_contract(_contract uuid, _action text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE me uuid := auth.uid(); c public.contracts;
BEGIN
  IF me IS NULL THEN RAISE EXCEPTION 'Entre para continuar.'; END IF;
  SELECT * INTO c FROM public.contracts WHERE id = _contract FOR UPDATE;
  IF c.id IS NULL OR me NOT IN (c.hirer_id, c.provider_id) THEN RAISE EXCEPTION 'Contrato não encontrado.'; END IF;
  IF c.status <> 'pending' THEN RAISE EXCEPTION 'Este contrato não pode mais ser alterado.'; END IF;
  IF EXISTS (SELECT 1 FROM public.account_status WHERE user_id = me AND status <> 'active') THEN
    RAISE EXCEPTION 'Sua conta está suspensa. Fale com o suporte da CONECTA IA.';
  END IF;
  IF _action = 'accept' THEN
    IF me = c.hirer_id THEN UPDATE public.contracts SET hirer_accepted_at = coalesce(hirer_accepted_at, now()), updated_at = now() WHERE id = c.id;
    ELSE UPDATE public.contracts SET provider_accepted_at = coalesce(provider_accepted_at, now()), updated_at = now() WHERE id = c.id; END IF;
    UPDATE public.contracts SET status = 'active', updated_at = now()
    WHERE id = c.id AND hirer_accepted_at IS NOT NULL AND provider_accepted_at IS NOT NULL;
  ELSIF _action = 'cancel' THEN
    UPDATE public.contracts SET status = 'cancelled', cancelled_at = now(), cancelled_by = me, updated_at = now() WHERE id = c.id;
  ELSE RAISE EXCEPTION 'Ação não permitida.'; END IF;
  SELECT status INTO c.status FROM public.contracts WHERE id = c.id;
  RETURN c.status;
END; $$;

REVOKE ALL ON FUNCTION public.create_contract(uuid) FROM public, anon;
REVOKE ALL ON FUNCTION public.respond_contract(uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.create_contract(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.respond_contract(uuid, text) TO authenticated;