ALTER TABLE public.profiles ADD COLUMN cover_path text CHECK (cover_path IS NULL OR (length(cover_path) <= 200 AND cover_path LIKE id::text || '/%'));
ALTER TABLE public.portfolio_items ADD COLUMN image_path text CHECK (image_path IS NULL OR (length(image_path) <= 200 AND image_path LIKE user_id::text || '/%'));

CREATE OR REPLACE FUNCTION public.can_see_avatar(_path text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE (p.avatar_path = _path OR p.cover_path = _path
           OR EXISTS (SELECT 1 FROM public.portfolio_items pi WHERE pi.user_id = p.id AND pi.image_path = _path))
      AND (
      p.is_public OR p.id = auth.uid()
      OR EXISTS (SELECT 1 FROM public.professional_matches m
        WHERE (m.user_a = auth.uid() AND m.user_b = p.id) OR (m.user_b = auth.uid() AND m.user_a = p.id))
      OR EXISTS (SELECT 1 FROM public.proposals pr
        WHERE (pr.provider_id = auth.uid() AND pr.hirer_id = p.id) OR (pr.hirer_id = auth.uid() AND pr.provider_id = p.id))
    )
  )
$$;

CREATE TABLE public.job_fee_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  opportunity_id uuid NOT NULL REFERENCES public.opportunities(id) ON DELETE CASCADE,
  hirer_id uuid NOT NULL,
  hired_name text NOT NULL CHECK (length(hired_name) BETWEEN 2 AND 120),
  salary numeric(12,2) NOT NULL CHECK (salary > 0),
  fee_rate numeric(5,2) NOT NULL,
  amount numeric(12,2) NOT NULL CHECK (amount > 0),
  currency text NOT NULL DEFAULT 'BRL',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','paid','refunded')),
  attempt int NOT NULL DEFAULT 1,
  mp_preference_id text,
  mp_payment_id text,
  paid_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX job_fee_payments_one_per_job ON public.job_fee_payments(opportunity_id);
CREATE INDEX job_fee_payments_hirer_idx ON public.job_fee_payments(hirer_id);
ALTER TABLE public.job_fee_payments ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.job_fee_payments TO authenticated;
GRANT ALL ON public.job_fee_payments TO service_role;
CREATE POLICY "job owner reads fee" ON public.job_fee_payments FOR SELECT TO authenticated USING (hirer_id = (select auth.uid()));

DROP FUNCTION public.admin_finance_report();
CREATE FUNCTION public.admin_finance_report()
RETURNS TABLE(payment_id uuid, kind text, contract_id uuid, contract_title text, hirer_name text, amount numeric, status text, paid_at timestamptz, created_at timestamptz, mp_payment_id text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  PERFORM public.require_staff(ARRAY['admin','financeiro']);
  RETURN QUERY
  SELECT * FROM (
    SELECT p.id, 'contrato'::text, c.id, c.title, coalesce(pr.name, 'Contratante'), p.amount, p.status, p.paid_at, p.created_at, p.mp_payment_id
    FROM public.contract_payments p JOIN public.contracts c ON c.id = p.contract_id LEFT JOIN public.profiles pr ON pr.id = p.hirer_id
    UNION ALL
    SELECT j.id, 'vaga'::text, o.id, o.title, coalesce(pr.name, 'Empresa'), j.amount, j.status, j.paid_at, j.created_at, j.mp_payment_id
    FROM public.job_fee_payments j JOIN public.opportunities o ON o.id = j.opportunity_id LEFT JOIN public.profiles pr ON pr.id = j.hirer_id
  ) x ORDER BY 9 DESC LIMIT 1000;
END; $$;
REVOKE EXECUTE ON FUNCTION public.admin_finance_report() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_finance_report() TO authenticated;