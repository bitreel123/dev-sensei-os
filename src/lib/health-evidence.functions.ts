import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { explorerInput } from './health-evidence';
import { parsePublicationReference } from './publication-lookup';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';

export const getDatasetRecords = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
  const { loadDatasetRecords } = await import('./health-evidence.server');
  try { return { records: await loadDatasetRecords(), unavailable: false }; }
  catch (error) { console.error('Evidence datasets unavailable', error); return { records: [], unavailable: true }; }
});

export const getExplorer = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .inputValidator(explorerInput)
  .handler(async ({ data }) => {
    const { loadExplorer } = await import('./health-evidence.server');
    return loadExplorer(data.query, data.cursor, data.dataset);
  });
export const getEvidence = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().regex(/^(news-[a-f0-9]{24}|research-[A-Z]{3}-[a-zA-Z0-9._-]{1,80})$/) }))
  .handler(async ({ data }) => {
    const { loadEvidence } = await import('./health-evidence.server');
    try { return { entry: await loadEvidence(data.id), unavailable: false }; }
    catch (error) { console.error('Evidence source unavailable', error); return { entry: null, unavailable: true }; }
  });
export const getFullText = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().regex(/^(news-[a-f0-9]{24}|research-[A-Z]{3}-[a-zA-Z0-9._-]{1,80})$/) }))
  .handler(async ({ data }) => {
    const { loadFullText } = await import('./health-evidence.server');
    try { return await loadFullText(data.id); } catch (error) { console.error('Full text unavailable', error); return null; }
  });

export const findPublication = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ reference: z.string().trim().min(1).max(300) }))
  .handler(async ({ data }) => {
    const ref = parsePublicationReference(data.reference);
    if (!ref) return { id: null, unavailable: false };
    const { resolvePublication } = await import('./health-evidence.server');
    try { return { id: await resolvePublication(ref), unavailable: false }; }
    catch (error) { console.error('Publication lookup unavailable', error); return { id: null, unavailable: true }; }
  });
