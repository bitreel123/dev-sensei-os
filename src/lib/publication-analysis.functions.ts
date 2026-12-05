import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';

export const getPublicationAnalysis = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ id: z.string().regex(/^(news-[a-f0-9]{24}|research-[A-Z]{3}-[a-zA-Z0-9._-]{1,80})$/) }))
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
