DROP POLICY "Users read their own saved searches" ON public.saved_searches;
DROP POLICY "Users add their own saved searches" ON public.saved_searches;
DROP POLICY "Users delete their own saved searches" ON public.saved_searches;
CREATE POLICY "Users read their own saved searches" ON public.saved_searches FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Users add their own saved searches" ON public.saved_searches FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Users delete their own saved searches" ON public.saved_searches FOR DELETE TO authenticated USING (user_id = (select auth.uid()));
CREATE INDEX saved_searches_user_created_idx ON public.saved_searches (user_id, created_at DESC);