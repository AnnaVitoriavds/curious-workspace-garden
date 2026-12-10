CREATE TABLE public.contract_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  contract_id uuid NOT NULL REFERENCES public.contracts(id) ON DELETE CASCADE,
  hirer_id uuid NOT NULL,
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
CREATE UNIQUE INDEX contract_payments_one_per_contract ON public.contract_payments(contract_id);
ALTER TABLE public.contract_payments ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.contract_payments TO authenticated;
GRANT ALL ON public.contract_payments TO service_role;
CREATE POLICY "contract parties read payments" ON public.contract_payments FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.contracts c WHERE c.id = contract_id AND auth.uid() IN (c.hirer_id, c.provider_id)));