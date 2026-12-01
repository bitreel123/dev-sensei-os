import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';

export const getCaseNews = createServerFn({ method: 'GET' })
  .inputValidator((d: unknown) => z.object({ terms: z.array(z.string().trim().min(3).max(40).regex(/^[\p{L}\p{N} ().-]+$/u)).max(4) }).parse(d))
  .handler(async ({ data }) => {
    const { loadCaseNews } = await import('./case-news.server');
    return loadCaseNews(data.terms);
  });
