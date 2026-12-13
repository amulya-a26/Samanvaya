ALTER TABLE public.studio_runs
ADD COLUMN IF NOT EXISTS repair_count integer NOT NULL DEFAULT 0;
