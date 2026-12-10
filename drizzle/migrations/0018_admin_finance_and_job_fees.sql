CREATE OR REPLACE FUNCTION public.admin_finance_report()
RETURNS TABLE(payment_id uuid, contract_id uuid, contract_title text, hirer_name text, amount numeric, status text, paid_at timestamptz, created_at timestamptz, mp_payment_id text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  PERFORM public.require_staff(ARRAY['admin','financeiro']);
  RETURN QUERY
  SELECT p.id, c.id, c.title, coalesce(pr.name, 'Contratante'), p.amount, p.status, p.paid_at, p.created_at, p.mp_payment_id
  FROM public.contract_payments p
  JOIN public.contracts c ON c.id = p.contract_id
  LEFT JOIN public.profiles pr ON pr.id = p.hirer_id
  ORDER BY p.created_at DESC
  LIMIT 1000;
END; $$;
REVOKE EXECUTE ON FUNCTION public.admin_finance_report() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_finance_report() TO authenticated;

CREATE OR REPLACE FUNCTION public.job_fee_rate(_salary numeric)
RETURNS numeric LANGUAGE sql IMMUTABLE SET search_path TO 'public' AS $$
  SELECT CASE WHEN _salary <= 2000 THEN 20 WHEN _salary <= 5000 THEN 30 ELSE 40 END::numeric
$$;

ALTER TABLE public.opportunities
  ADD COLUMN job_salary numeric(12,2),
  ADD COLUMN job_contract_type text,
  ADD COLUMN job_hours text,
  ADD COLUMN job_benefits text,
  ADD COLUMN job_requirements text,
  ADD COLUMN job_fee_rate numeric(5,2),
  ADD COLUMN job_fee_amount numeric(12,2);

CREATE OR REPLACE FUNCTION public.require_job_details()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF NEW.category = 'empregos' AND NEW.status = 'published' THEN
    IF NEW.job_salary IS NULL OR NEW.job_salary <= 0 THEN RAISE EXCEPTION 'Informe o salário mensal da vaga.'; END IF;
    IF coalesce(length(trim(NEW.job_contract_type)),0) < 2 THEN RAISE EXCEPTION 'Informe o tipo de contratação.'; END IF;
    IF coalesce(length(trim(NEW.job_hours)),0) < 3 THEN RAISE EXCEPTION 'Informe a jornada de trabalho.'; END IF;
    IF coalesce(length(trim(NEW.job_requirements)),0) < 10 THEN RAISE EXCEPTION 'Descreva os requisitos da vaga.'; END IF;
    IF public.detect_external_contact(concat_ws(' ', NEW.job_benefits, NEW.job_requirements)) IS NOT NULL THEN
      RAISE EXCEPTION 'Para sua segurança, não inclua contatos ou redes sociais na vaga.';
    END IF;
  END IF;
  IF NEW.job_salary IS NOT NULL AND NEW.job_salary > 0 THEN
    NEW.job_fee_rate := public.job_fee_rate(NEW.job_salary);
    NEW.job_fee_amount := round(NEW.job_salary * NEW.job_fee_rate / 100, 2);
  ELSE
    NEW.job_fee_rate := NULL; NEW.job_fee_amount := NULL;
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER opportunities_require_job_details BEFORE INSERT OR UPDATE ON public.opportunities
FOR EACH ROW EXECUTE FUNCTION public.require_job_details();