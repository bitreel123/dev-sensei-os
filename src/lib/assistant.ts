import { z } from 'zod';

export const assistantInput = z.object({
  question: z.string().trim().min(3).max(4000),
  history: z.array(z.object({ role: z.enum(['user', 'assistant']), text: z.string().max(6000) })).max(8).default([]),
});
export type AssistantSource = { n: number; title: string; journal: string; year: string; authors: string; url: string; evidenceId: string | null };
export type AssistantReply = { answer: string; sources: AssistantSource[]; error: string | null };

const STOP = new Set('about above after again against also among analyse analyze and any are because been before being between both but can compare could detail detailed does each effect effects explain from have how important including into its more most must other over research should some such than that their them then there these they this those through under using what when where which while with within without would your evidence studies study between connect identify distinguish'.split(' '));

/** Turns a long natural-language question into a relevance-ranked literature query. */
export function retrievalQuery(question: string): string {
  const seen = new Set<string>();
  const words = (question.toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}-]*/gu) ?? [])
    .filter(w => (w.length > 3 || /\d/.test(w)) && !STOP.has(w) && !seen.has(w) && seen.add(w))
    .slice(0, 8);
  if (!words.length) return '';
  return `(${words.map(w => `"${w.replace(/"/g, '')}"`).join(' OR ')}) AND OPEN_ACCESS:Y AND HAS_ABSTRACT:Y`;
}

/** Keeps only citation markers that point at a supplied source. */
export function citedSources(answer: string, sources: AssistantSource[]): AssistantSource[] {
  const used = new Set([...answer.matchAll(/\[(\d{1,2})\]/g)].map(m => Number(m[1])));
  return sources.filter(s => used.has(s.n));
}
