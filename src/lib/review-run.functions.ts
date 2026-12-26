import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { MAX_ABSTRACT_CHARS, MAX_CLAIM_CHARS } from './review-run';

// Signed-in accounts only: each call runs the paid engine on one pasted abstract.
export const runAbstractReview = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ text: z.string().min(80).max(MAX_ABSTRACT_CHARS), claim: z.string().max(MAX_CLAIM_CHARS), blind: z.boolean() }))
  .handler(async ({ data }) => {
    const { reviewAbstract } = await import('./review-run.server');
    return reviewAbstract(data);
  });
