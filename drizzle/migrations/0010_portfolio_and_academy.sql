CREATE TABLE public.portfolio_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('project','work','course','certificate')),
  title text NOT NULL CHECK (char_length(title) BETWEEN 2 AND 160),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 1500),
  institution text NOT NULL DEFAULT '' CHECK (char_length(institution) <= 160),
  year integer CHECK (year IS NULL OR year BETWEEN 1950 AND 2100),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX portfolio_items_user_idx ON public.portfolio_items(user_id);
GRANT SELECT ON public.portfolio_items TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.portfolio_items TO authenticated;
GRANT ALL ON public.portfolio_items TO service_role;
ALTER TABLE public.portfolio_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY portfolio_owner ON public.portfolio_items FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY portfolio_public ON public.portfolio_items FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = portfolio_items.user_id AND p.is_public));
CREATE TRIGGER restrict_suspended BEFORE INSERT ON public.portfolio_items
  FOR EACH ROW EXECUTE FUNCTION public.block_restricted_accounts('user_id');
CREATE OR REPLACE FUNCTION public.block_portfolio_contact()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF public.detect_external_contact(NEW.title || ' ' || NEW.description || ' ' || NEW.institution) IS NOT NULL THEN
    RAISE EXCEPTION 'Para sua segurança, não inclua telefone, e-mail, links ou redes sociais. Os contatos acontecem dentro do Conecta IA.';
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER portfolio_no_contact BEFORE INSERT OR UPDATE ON public.portfolio_items
  FOR EACH ROW EXECUTE FUNCTION public.block_portfolio_contact();