
-- ===== Terms of use, versioned per audience =====
CREATE TABLE public.terms_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  audience text NOT NULL CHECK (audience IN ('provide','hire','job')),
  version integer NOT NULL CHECK (version > 0),
  title text NOT NULL CHECK (char_length(title) BETWEEN 3 AND 160),
  summary text NOT NULL DEFAULT '' CHECK (char_length(summary) <= 800),
  body text NOT NULL CHECK (char_length(body) BETWEEN 20 AND 60000),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','retired')),
  requires_reacceptance boolean NOT NULL DEFAULT true,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  published_at timestamptz,
  UNIQUE (audience, version)
);
CREATE UNIQUE INDEX terms_one_published ON public.terms_documents(audience) WHERE status = 'published';
GRANT SELECT ON public.terms_documents TO anon, authenticated;
GRANT ALL ON public.terms_documents TO service_role;
ALTER TABLE public.terms_documents ENABLE ROW LEVEL SECURITY;
CREATE POLICY terms_public_read ON public.terms_documents FOR SELECT TO anon, authenticated
  USING (status IN ('published','retired'));

CREATE TABLE public.terms_acceptances (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  document_id uuid NOT NULL REFERENCES public.terms_documents(id),
  audience text NOT NULL,
  version integer NOT NULL,
  accepted_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, document_id)
);
CREATE INDEX terms_acceptances_user_idx ON public.terms_acceptances(user_id, audience, version DESC);
GRANT SELECT ON public.terms_acceptances TO authenticated;
GRANT ALL ON public.terms_acceptances TO service_role;
ALTER TABLE public.terms_acceptances ENABLE ROW LEVEL SECURITY;
CREATE POLICY terms_acceptances_own_read ON public.terms_acceptances FOR SELECT TO authenticated
  USING (user_id = auth.uid());

-- The terms the caller still has to accept for their objective (no row when up to date).
CREATE OR REPLACE FUNCTION public.pending_terms()
RETURNS TABLE (id uuid, audience text, version integer, title text, summary text, body text, published_at timestamptz, previously_accepted integer)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE aud text; cur public.terms_documents; needed integer; last_ok integer;
BEGIN
  IF auth.uid() IS NULL THEN RETURN; END IF;
  SELECT p.service_intent INTO aud FROM public.profiles p WHERE p.id = auth.uid();
  aud := coalesce(aud, auth.jwt()->'user_metadata'->>'service_intent');
  IF aud IS NULL OR aud NOT IN ('provide','hire','job') THEN RETURN; END IF;
  SELECT * INTO cur FROM public.terms_documents d WHERE d.audience = aud AND d.status = 'published';
  IF cur.id IS NULL THEN RETURN; END IF;
  -- Oldest version a person must have accepted: the newest one that demanded re-acceptance.
  SELECT max(d.version) INTO needed FROM public.terms_documents d
    WHERE d.audience = aud AND d.status IN ('published','retired') AND (d.requires_reacceptance OR d.version = 1);
  SELECT max(a.version) INTO last_ok FROM public.terms_acceptances a WHERE a.user_id = auth.uid() AND a.audience = aud;
  IF last_ok IS NOT NULL AND last_ok >= coalesce(needed, 1) THEN RETURN; END IF;
  RETURN QUERY SELECT cur.id, cur.audience, cur.version, cur.title, cur.summary, cur.body, cur.published_at, last_ok;
END; $$;
REVOKE ALL ON FUNCTION public.pending_terms() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.pending_terms() TO authenticated;

CREATE OR REPLACE FUNCTION public.accept_terms(_document_id uuid)
RETURNS timestamptz LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE d public.terms_documents; t timestamptz;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Entre na sua conta para aceitar os termos.'; END IF;
  SELECT * INTO d FROM public.terms_documents WHERE id = _document_id;
  IF d.id IS NULL OR d.status <> 'published' THEN
    RAISE EXCEPTION 'Esta versão dos termos não está mais vigente. Atualize a página.';
  END IF;
  INSERT INTO public.terms_acceptances(user_id, document_id, audience, version)
  VALUES (auth.uid(), d.id, d.audience, d.version)
  ON CONFLICT (user_id, document_id) DO UPDATE SET user_id = EXCLUDED.user_id
  RETURNING accepted_at INTO t;
  RETURN t;
END; $$;
REVOKE ALL ON FUNCTION public.accept_terms(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.accept_terms(uuid) TO authenticated;

-- Admin: list every version including drafts.
CREATE OR REPLACE FUNCTION public.admin_list_terms()
RETURNS SETOF public.terms_documents LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  PERFORM public.require_staff(ARRAY['admin']);
  RETURN QUERY SELECT * FROM public.terms_documents ORDER BY audience, version DESC;
END; $$;
REVOKE ALL ON FUNCTION public.admin_list_terms() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_list_terms() TO authenticated;

-- Admin: create a new draft version (when _id is null) or edit an existing draft.
CREATE OR REPLACE FUNCTION public.admin_save_terms(_id uuid, _audience text, _title text, _summary text, _body text, _requires_reacceptance boolean)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE rid uuid; v integer;
BEGIN
  PERFORM public.require_staff(ARRAY['admin']);
  IF _id IS NULL THEN
    IF _audience NOT IN ('provide','hire','job') THEN RAISE EXCEPTION 'Público inválido.'; END IF;
    PERFORM pg_advisory_xact_lock(hashtext('terms:' || _audience));
    SELECT coalesce(max(version), 0) + 1 INTO v FROM public.terms_documents WHERE audience = _audience;
    INSERT INTO public.terms_documents(audience, version, title, summary, body, requires_reacceptance, created_by)
    VALUES (_audience, v, trim(_title), trim(coalesce(_summary, '')), trim(_body), coalesce(_requires_reacceptance, true), auth.uid())
    RETURNING id INTO rid;
  ELSE
    UPDATE public.terms_documents
       SET title = trim(_title), summary = trim(coalesce(_summary, '')), body = trim(_body),
           requires_reacceptance = coalesce(_requires_reacceptance, true), updated_at = now()
     WHERE id = _id AND status = 'draft'
    RETURNING id INTO rid;
    IF rid IS NULL THEN RAISE EXCEPTION 'Só rascunhos podem ser editados. Crie uma nova versão.'; END IF;
  END IF;
  INSERT INTO public.admin_audit_logs(actor_id, action, details)
  VALUES (auth.uid(), 'terms.save', jsonb_build_object('document_id', rid));
  RETURN rid;
END; $$;
REVOKE ALL ON FUNCTION public.admin_save_terms(uuid, text, text, text, text, boolean) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_save_terms(uuid, text, text, text, text, boolean) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_publish_terms(_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE d public.terms_documents;
BEGIN
  PERFORM public.require_staff(ARRAY['admin']);
  SELECT * INTO d FROM public.terms_documents WHERE id = _id FOR UPDATE;
  IF d.id IS NULL OR d.status <> 'draft' THEN RAISE EXCEPTION 'Só rascunhos podem ser publicados.'; END IF;
  IF EXISTS (SELECT 1 FROM public.terms_documents WHERE audience = d.audience AND version > d.version AND status <> 'draft') THEN
    RAISE EXCEPTION 'Já existe uma versão mais recente publicada.';
  END IF;
  UPDATE public.terms_documents SET status = 'retired', updated_at = now() WHERE audience = d.audience AND status = 'published';
  UPDATE public.terms_documents SET status = 'published', published_at = now(), updated_at = now() WHERE id = _id;
  INSERT INTO public.admin_audit_logs(actor_id, action, details)
  VALUES (auth.uid(), 'terms.publish', jsonb_build_object('document_id', _id, 'audience', d.audience, 'version', d.version, 'requires_reacceptance', d.requires_reacceptance));
END; $$;
REVOKE ALL ON FUNCTION public.admin_publish_terms(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_publish_terms(uuid) TO authenticated;

-- Initial versions (editable later in the admin console).
INSERT INTO public.terms_documents(audience, version, title, summary, body, status, requires_reacceptance, published_at) VALUES
('provide', 1, 'Termo de uso para prestadores de serviços e freelancers',
 'Usar o Conecta IA é gratuito para você. O valor combinado pelo seu serviço não sofre desconto da taxa do Conecta IA. Toda negociação acontece dentro da plataforma.',
$md$## Uso gratuito
- Criar conta, perfil, portfólio, enviar propostas, fazer matches, conversar e usar a inteligência artificial disponibilizada é gratuito.
- Não existem mensalidades, taxas de cadastro ou créditos para acessar projetos ou enviar propostas.

## Seu valor é integral
- O valor que você combinar pelo serviço não sofre desconto da taxa de intermediação do Conecta IA. A taxa é paga apenas por quem contrata.
- Custos do provedor financeiro, quando existirem, serão mostrados antes de qualquer contratação.

## Negociação dentro da plataforma
- Toda negociação de serviços deve acontecer dentro do Conecta IA.
- É proibido compartilhar telefone, e-mail, redes sociais, chaves PIX, dados bancários ou links de pagamento para fechar serviços fora da plataforma.
- Mensagens com esse conteúdo são bloqueadas e podem gerar orientações, advertências e revisão pela moderação. Você pode contestar cada ocorrência.

## Pagamento e liberação
- O pagamento seguirá as condições do contrato e do provedor financeiro autorizado.
- A liberação dos valores dependerá da conclusão e da aprovação do serviço, conforme o contrato.
- O pagamento protegido pela plataforma ainda está em implantação. Enquanto não estiver disponível, nenhuma cobrança ou repasse é feito pelo Conecta IA.

## Evidências e disputas
- As evidências de entrega poderão ser analisadas por inteligência artificial e pela equipe de moderação autorizada. A IA ajuda na análise, mas não decide sozinha sobre pagamentos.
- Em caso de conflito, será possível abrir uma disputa para mediação.

## Seus dados
- Telefone e dados privados não aparecem no seu perfil público.
- Você pode consultar estes termos e o histórico dos seus aceites a qualquer momento na página Termos de uso.$md$,
 'published', true, now()),
('hire', 1, 'Termo de uso para clientes e empresas contratantes',
 'Na Conecta IA, você só paga a taxa de intermediação quando fecha uma contratação de serviço. Explorar profissionais, publicar projetos, conversar, receber propostas e negociar é gratuito.',
$md$## Na Conecta IA, você só paga a taxa de intermediação quando fecha uma contratação de serviço
- Explorar profissionais, publicar projetos, conversar, receber propostas e negociar é gratuito.
- Ao formalizar uma contratação, é aplicada uma taxa de intermediação calculada conforme as características do projeto e as regras comerciais da plataforma.
- A taxa é mostrada de forma transparente antes da confirmação e precisa ser aceita por você. Não há cobranças surpresa.

## Como a taxa é analisada
- A taxa segue faixas por valor do projeto definidas pela administração do Conecta IA. O cálculo é feito pelo sistema com regras fixas e verificáveis; a inteligência artificial não define percentuais.
- O resumo antes da contratação mostra separadamente o valor do serviço, a taxa, o valor da taxa e o total que você paga.
- O profissional recebe o valor combinado integralmente.

## Pagamento
- O pagamento será feito pela plataforma, por meio de um provedor financeiro autorizado.
- O pagamento protegido ainda está em implantação. Enquanto não estiver disponível, nenhuma cobrança é feita pelo Conecta IA.

## Aprovação das entregas e liberação de valores
- O profissional envia as evidências da entrega conforme o escopo e os critérios de aprovação do contrato.
- Você poderá aprovar o serviço, pedir ajustes, informar um problema ou abrir uma disputa.
- Os valores só são liberados ao profissional depois da aprovação e da validação das condições do contrato. O prazo de análise será informado no contrato.

## Resolução de conflitos
- Em caso de discordância, as duas partes podem apresentar justificativas e evidências. A administração faz a análise final, e todas as decisões ficam registradas.

## Cancelamento e reembolso
- As regras de cancelamento e as condições de reembolso de cada contratação serão apresentadas no contrato, antes do pagamento.

## Responsabilidades das partes
- Você é responsável por descrever o projeto com veracidade, fornecer os materiais combinados e analisar as entregas no prazo.
- O profissional é responsável por executar o serviço conforme o contrato.

## Comunicação interna
- Toda negociação de serviços deve acontecer dentro do Conecta IA. É proibido compartilhar contatos, chaves PIX, dados bancários ou links de pagamento externo para fechar fora da plataforma.

## Uso da inteligência artificial
- A IA ajuda a escrever briefings, revisar projetos e organizar informações. Ela sugere, mas você aprova a versão final. A IA não contrata, não aceita propostas e não libera pagamentos.$md$,
 'published', true, now()),
('job', 1, 'Termo de uso para quem busca emprego',
 'O acesso às vagas, candidaturas, currículos, capacitações e certificados disponibilizados é gratuito. A plataforma facilita o acesso às oportunidades, mas não garante contratação.',
$md$## Uso gratuito
- Acessar vagas, se candidatar, montar currículo e portfólio, fazer capacitações e receber os certificados disponibilizados é gratuito.
- Nenhuma cobrança é feita a candidatos, nem quando você é contratado.

## O que a plataforma faz
- O Conecta IA facilita o contato entre você e as oportunidades, mas não garante contratação.
- As decisões de contratação são das empresas e pessoas que publicam as vagas.

## Seus dados
- Telefone e dados privados não aparecem no seu perfil público.
- Certificados e cursos informados por você aparecem como informados pela própria pessoa, sem selo de verificação.

## Uso da inteligência artificial
- A IA ajuda a melhorar currículo e perfil e a se preparar para oportunidades. Ela não se candidata nem envia mensagens por você.

## Consulta
- Você pode consultar estes termos e o histórico dos seus aceites a qualquer momento na página Termos de uso.$md$,
 'published', true, now());

-- ===== Detailed projects =====
ALTER TABLE public.opportunities
  ADD COLUMN details jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN budget_mode text CHECK (budget_mode IN ('fixed','range','ai_help','open')),
  ADD COLUMN budget_min numeric CHECK (budget_min >= 0),
  ADD COLUMN budget_max numeric CHECK (budget_max >= 0);
ALTER TABLE public.opportunities ADD CONSTRAINT opportunities_details_size CHECK (pg_column_size(details) < 100000);
ALTER TABLE public.opportunities ADD CONSTRAINT opportunities_budget_range CHECK (budget_min IS NULL OR budget_max IS NULL OR budget_min <= budget_max);

-- New freelance/service projects must carry a real brief, not just a title and a generic text.
CREATE OR REPLACE FUNCTION public.require_project_brief()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
DECLARE k text;
BEGIN
  IF NEW.category NOT IN ('freelancer','servicos') THEN RETURN NEW; END IF;
  FOREACH k IN ARRAY ARRAY['objective','problem','expected_result','deliverables','acceptance_criteria','work_mode'] LOOP
    IF char_length(trim(coalesce(NEW.details->>k, ''))) < 2 THEN
      RAISE EXCEPTION 'Complete todas as etapas do projeto antes de publicar (falta: %).', k;
    END IF;
  END LOOP;
  IF NEW.budget_mode IS NULL THEN RAISE EXCEPTION 'Escolha como deseja tratar o orçamento.'; END IF;
  IF NEW.budget_mode = 'fixed' AND coalesce(NEW.budget, 0) <= 0 THEN RAISE EXCEPTION 'Informe o valor do orçamento.'; END IF;
  IF NEW.budget_mode = 'range' AND (NEW.budget_min IS NULL OR NEW.budget_max IS NULL) THEN RAISE EXCEPTION 'Informe o valor mínimo e o máximo.'; END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER require_project_brief BEFORE INSERT ON public.opportunities FOR EACH ROW EXECUTE FUNCTION public.require_project_brief();

-- Contact/payment detector also covers the structured brief.
CREATE OR REPLACE FUNCTION public.block_external_contact_fields()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
DECLARE body text;
BEGIN
  IF TG_TABLE_NAME = 'opportunities' THEN
    IF NEW.category NOT IN ('freelancer','servicos') THEN RETURN NEW; END IF;
    body := coalesce(NEW.title, '') || E'\n' || coalesce(NEW.description, '') || E'\n' ||
      coalesce((SELECT string_agg(value, E'\n') FROM jsonb_each_text(NEW.details - 'attachments')), '');
  ELSE
    body := coalesce(NEW.scope, '') || E'\n' || coalesce(NEW.deliverables, '') || E'\n' || coalesce(NEW.message, '');
  END IF;
  IF public.detect_external_contact(body) IS NOT NULL THEN
    RAISE EXCEPTION 'Para sua segurança, todas as negociações e pagamentos de serviços devem acontecer dentro do Conecta IA. Continue sua conversa utilizando nossas ferramentas de contratação protegida.';
  END IF;
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS protect_contact ON public.opportunities;
CREATE TRIGGER protect_contact BEFORE INSERT OR UPDATE OF title, description, category, details ON public.opportunities FOR EACH ROW EXECUTE FUNCTION public.block_external_contact_fields();

-- Project attachments in the private project-files bucket, under the owner's folder.
CREATE POLICY project_files_owner_insert ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'project-files' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY project_files_owner_delete ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'project-files' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY project_files_read ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'project-files' AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR EXISTS (
      SELECT 1 FROM public.opportunities o
      WHERE o.status = 'published'
        AND o.owner_id::text = (storage.foldername(name))[1]
        AND o.details->'attachments' @> jsonb_build_array(jsonb_build_object('path', name))
    )
  ));
