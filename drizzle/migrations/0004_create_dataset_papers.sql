CREATE TABLE public.dataset_papers (
 user_id uuid NOT NULL,
 evidence_id text NOT NULL,
 title text NOT NULL,
 source text NOT NULL DEFAULT '',
 doi text,
 saved_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY (user_id, evidence_id)
);
GRANT SELECT, INSERT, DELETE ON public.dataset_papers TO authenticated;
GRANT ALL ON public.dataset_papers TO service_role;
ALTER TABLE public.dataset_papers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own dataset papers" ON public.dataset_papers FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Save own dataset papers" ON public.dataset_papers FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Remove own dataset papers" ON public.dataset_papers FOR DELETE TO authenticated USING (auth.uid() = user_id);