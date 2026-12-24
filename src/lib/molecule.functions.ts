import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { parseCompound } from './molecule';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';

// Read-only lookup of a public reference structure; nothing is stored and no model is called.
export const getMolecule = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ name: z.string().trim().min(3).max(60).regex(/^[A-Za-z][A-Za-z0-9 '-]+$/) }))
  .handler(async ({ data }) => {
    for (const dimension of [3, 2] as const) {
      try {
        const response = await fetch(`https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/${encodeURIComponent(data.name)}/JSON?record_type=${dimension}d`, { signal: AbortSignal.timeout(8000) });
        if (response.status === 404 || response.status === 400) continue;
        if (!response.ok) return { molecule: null, unavailable: true };
        const molecule = parseCompound(await response.json(), data.name, dimension);
        if (molecule) return { molecule, unavailable: false };
      } catch (error) { console.error('Molecule reference unavailable', error); return { molecule: null, unavailable: true }; }
    }
    return { molecule: null, unavailable: false };
  });
