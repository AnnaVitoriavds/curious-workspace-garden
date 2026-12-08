CREATE OR REPLACE FUNCTION public.require_project_brief()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
DECLARE k text; labels jsonb := '{"objective":"objetivo principal","problem":"problema a resolver","expected_result":"resultado esperado","deliverables":"entregáveis","acceptance_criteria":"critérios de aprovação","work_mode":"modalidade"}';
BEGIN
  IF NEW.category NOT IN ('freelancer','servicos') THEN RETURN NEW; END IF;
  FOREACH k IN ARRAY ARRAY['objective','problem','expected_result','deliverables','acceptance_criteria','work_mode'] LOOP
    IF char_length(trim(coalesce(NEW.details->>k, ''))) < 2 THEN
      RAISE EXCEPTION 'Complete todas as etapas do projeto antes de publicar (falta: %).', labels->>k;
    END IF;
  END LOOP;
  IF NEW.budget_mode IS NULL THEN RAISE EXCEPTION 'Escolha como deseja tratar o orçamento.'; END IF;
  IF NEW.budget_mode = 'fixed' AND coalesce(NEW.budget, 0) <= 0 THEN RAISE EXCEPTION 'Informe o valor do orçamento.'; END IF;
  IF NEW.budget_mode = 'range' AND (NEW.budget_min IS NULL OR NEW.budget_max IS NULL) THEN RAISE EXCEPTION 'Informe o valor mínimo e o máximo.'; END IF;
  RETURN NEW;
END; $$;