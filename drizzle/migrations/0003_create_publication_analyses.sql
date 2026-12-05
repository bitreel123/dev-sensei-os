CREATE TABLE public.publication_analyses (
  evidence_id text PRIMARY KEY,
  result jsonb NOT NULL,
  generated_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.publication_analyses TO service_role;
ALTER TABLE public.publication_analyses ENABLE ROW LEVEL SECURITY;