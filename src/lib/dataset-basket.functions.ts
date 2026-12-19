import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { buildDatasetBundle, comparePapers, type BundlePaper } from './dataset-bundle';

export const exportDatasetBasket = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ ids: z.array(z.string().regex(/^(news-[a-f0-9]{24}|research-[A-Z]{3}-[a-zA-Z0-9._-]{1,80})$/)).min(1).max(100) }))
  .handler(async ({ data, context }) => {
    const ids = [...new Set(data.ids)];
    const { data: saved, error } = await context.supabase.from('dataset_papers').select('evidence_id').eq('user_id', context.userId).in('evidence_id', ids);
    if (error) throw new Error('Your saved papers could not be loaded. Please try again.');
    if (saved?.length !== ids.length) throw new Error('Only papers in your own dataset basket can be exported.');
    const { loadEvidence, loadFullText } = await import('./health-evidence.server');
    const { readCachedAnalysis } = await import('./publication-cache.server');
    const papers: BundlePaper[] = [];
    const unavailable: { id: string; title: string; reason: string }[] = [];
    // Bounded provider concurrency; exports never trigger model generation or privileged writes.
    for (let offset = 0; offset < ids.length; offset += 4) {
      await Promise.all(ids.slice(offset, offset + 4).map(async id => {
        try {
          const [entry, result] = await Promise.all([loadEvidence(id), readCachedAnalysis(id)]);
          if (!entry) { unavailable.push({ id, title: id, reason: 'Publication unavailable; retained in your basket.' }); return; }
          const content = entry.article_content ?? (result?.analysis ? await loadFullText(id) : null);
          papers.push({ entry, result, content });
        } catch { unavailable.push({ id, title: id, reason: 'Source unavailable; retained in your basket.' }); }
      }));
    }
    papers.sort((a, b) => ids.indexOf(a.entry.id) - ids.indexOf(b.entry.id));
    const bundle = buildDatasetBundle(papers);
    return { ...bundle, skipped: [...bundle.skipped, ...unavailable] };
  });

export const compareDatasetBasket = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ ids: z.array(z.string().regex(/^(news-[a-f0-9]{24}|research-[A-Z]{3}-[a-zA-Z0-9._-]{1,80})$/)).min(1).max(25) }))
  .handler(async ({ data, context }) => {
    const ids = [...new Set(data.ids)];
    const { data: saved, error } = await context.supabase.from('dataset_papers').select('evidence_id, title').eq('user_id', context.userId).in('evidence_id', ids);
    if (error) throw new Error('Your saved papers could not be loaded. Please try again.');
    if (saved?.length !== ids.length) throw new Error('Only papers in your own dataset basket can be compared.');
    const { readCachedAnalysis } = await import('./publication-cache.server');
    // Comparison reads saved analyses only; it never triggers model generation.
    const papers = await Promise.all(saved.map(async paper => ({ id: paper.evidence_id, title: paper.title, result: await readCachedAnalysis(paper.evidence_id) })));
    papers.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
    return { rows: comparePapers(papers) };
  });
