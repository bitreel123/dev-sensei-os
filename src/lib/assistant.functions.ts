import { createServerFn } from '@tanstack/react-start';
import { assistantInput } from './assistant';

export const askResearchAssistant = createServerFn({ method: 'POST' })
  .inputValidator((d: unknown) => assistantInput.parse(d))
  .handler(async ({ data }) => {
    const { askAssistant } = await import('./assistant.server');
    return askAssistant(data.question, data.history);
  });
