CREATE OR REPLACE FUNCTION public.block_external_contact_fields()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
DECLARE body text;
BEGIN
  IF TG_TABLE_NAME = 'opportunities' THEN
    IF NEW.category NOT IN ('freelancer','servicos') THEN RETURN NEW; END IF;
    body := coalesce(NEW.title, '') || E'\n' || coalesce(NEW.description, '');
  ELSE
    body := coalesce(NEW.scope, '') || E'\n' || coalesce(NEW.deliverables, '') || E'\n' || coalesce(NEW.message, '');
  END IF;
  IF public.detect_external_contact(body) IS NOT NULL THEN
    RAISE EXCEPTION 'Para sua segurança, todas as negociações e pagamentos de serviços devem acontecer dentro do Conecta IA. Continue sua conversa utilizando nossas ferramentas de contratação protegida.';
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER protect_contact BEFORE INSERT ON public.proposals FOR EACH ROW EXECUTE FUNCTION public.block_external_contact_fields();
CREATE TRIGGER protect_contact BEFORE INSERT OR UPDATE OF title, description, category ON public.opportunities FOR EACH ROW EXECUTE FUNCTION public.block_external_contact_fields();