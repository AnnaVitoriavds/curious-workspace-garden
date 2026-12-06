ALTER TABLE public.match_settings ALTER COLUMN super_daily_limit SET DEFAULT 10;
UPDATE public.match_settings SET super_daily_limit=10,updated_at=now() WHERE id=true;