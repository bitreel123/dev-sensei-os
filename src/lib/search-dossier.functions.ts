import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { dossierRow } from './search-dossier';

// Reads saved analyses only; it never starts the engine, so opening a search costs nothing extra.
export const getSearchDossier = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ papers: z.array(z.object({ id: z.string().regex(/^(news-[a-f0-9]{24}|research-[A-Z]{3}-[a-zA-Z0-9._-]{1,80})$/), title: z.string().max(600) })).min(1).max(8) }))
  .handler(async ({ data }) => {
    const { readCachedAnalysis } = await import('./publication-cache.server');
    const rows = await Promise.all(data.papers.map(async paper => dossierRow(paper.id, paper.title, await readCachedAnalysis(paper.id))));
    return { rows };
  });
