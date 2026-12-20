import { createServerFn } from '@tanstack/react-start';
import { assistantInput } from './assistant';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';

// Answers use the paid engine, so they need a signed-in account.
export const askResearchAssistant = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => assistantInput.parse(d))
  .handler(async ({ data }) => {
    const { askAssistant } = await import('./assistant.server');
    return askAssistant(data.question, data.history);
  });
