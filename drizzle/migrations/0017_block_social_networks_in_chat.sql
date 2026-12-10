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
  IF t2 ~ '(tiktok\.com|linkedin\.com|youtube\.com|youtu\.be|twitter\.com|x\.com/|threads\.net|kwai\.com|snapchat\.com|pinterest\.com|behance\.net|vm\.tiktok)'
     OR t ~ '\m(instagram|insta|tiktok|tik\s+tok|kwai|facebook|linkedin|twitter|youtube|snapchat|pinterest|threads|telegram|whatsapp|whats|wpp|zap|zapzap|discord|skype|behance|onlyfans)\M'
     OR compact ~ '(instagram|tiktok|facebook|linkedin|whatsapp|telegram|youtube|snapchat|discord)' THEN
    RETURN 'social';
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