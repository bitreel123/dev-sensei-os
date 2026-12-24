import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';

const idInput = z.object({ id: z.string().regex(/^(news-[a-f0-9]{24}|research-[A-Z]{3}-[a-zA-Z0-9._-]{1,80})$/) });

// Signed-in accounts only: returns an analysis that is already saved and never starts the engine.
export const getSavedPublicationAnalysis = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(idInput)
  .handler(async ({ data }) => {
    const { readCachedAnalysis } = await import('./publication-cache.server');
    return readCachedAnalysis(data.id);
  });

// Starting a new analysis uses the paid engine, so it needs a signed-in account.
export const getPublicationAnalysis = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(idInput)
  .handler(async ({ data }) => {
    const { loadEvidence, loadFullText } = await import('./health-evidence.server');
    const { analyzePublication } = await import('./publication-analysis.server');
    const { readCachedAnalysis, writeCachedAnalysis } = await import('./publication-cache.server');
    const cached = await readCachedAnalysis(data.id);
    if (cached) return cached;
    const entry = await loadEvidence(data.id);
    if (!entry) return { analysis: null, model: null, generated_at: new Date().toISOString(), discarded: 0, passages: [], error: 'This publication could not be found.' };
    const content = entry.article_content ?? await loadFullText(data.id).catch(() => null);
    const result = await analyzePublication(entry, content);
    if (!result.analysis) console.error('analysis not cached:', result.error);
    await writeCachedAnalysis(data.id, result);
    return result;
  });
