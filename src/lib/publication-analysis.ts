import type { ArticleContent } from './health-article';

// Every extracted item cites a verbatim quote and the passage number it came from.
type Grounded = { quote: string; block: number };
export type AnatomyItem = Grounded & { structure: string; system: string; level: string; role: string; effect: string };
export type PathogenItem = Grounded & { name: string; kind: string; morphology: string; entry_route: string; target: string };
export type StepItem = Grounded & { step: string; description: string };
export type CaseItem = Grounded & { period: string; year: string; location: string; count: string; what_happened: string; response: string };
export type MolecularItem = Grounded & { category: string; name: string; value: string; context: string };
export type BiotechItem = Grounded & { technology: string; application: string };
export type DrugItem = Grounded & { name: string; drug_class: string; mechanism: string; stage: string; outcome: string; comparator: string; adverse_effects: string };
export type FindingItem = Grounded & { finding: string };
export type OverviewSection = Grounded & { heading: string; text: string };
export type TripleItem = Grounded & { subject: string; relation: string; object: string; evidence_type: string };
export type PublicationAnalysis = {
  headline: string; findings: FindingItem[]; anatomy: AnatomyItem[]; pathogens: PathogenItem[]; mechanism: StepItem[]; cases: CaseItem[];
  molecular: MolecularItem[]; biotech: BiotechItem[]; drugs: DrugItem[]; triples: TripleItem[];
  overview: OverviewSection[]; training_suitable: string; training_reason: string;
};
export type AnalysisResult = { analysis: PublicationAnalysis | null; model: string | null; generated_at: string; discarded: number; passages: string[]; error: string | null };
export const LIST_KEYS = ['findings', 'anatomy', 'pathogens', 'mechanism', 'cases', 'molecular', 'biotech', 'drugs', 'triples', 'overview'] as const;
// Public name for the analysis engine; provider model names are never exposed to users.
export const ENGINE_NAME = 'Jeradin Evidence Engine';
export const isTrainingSuitable = (a: PublicationAnalysis) => /^yes$/i.test((a.training_suitable ?? '').trim()) && a.triples.length + a.findings.length >= 3;

export function publicationPassages(summary: string, content: ArticleContent | null | undefined): string[] {
  const fromContent = (content?.blocks ?? []).map(b => b.type === 'table' ? `${b.text} ${b.rows.map(r => r.map(c => c.text).join(' | ')).join(' ; ')}` : b.text);
  return [...summary.split(/\n\n+/), ...fromContent].map(t => t.replace(/\s+/g, ' ').trim()).filter(Boolean);
}
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
// Drops any item whose quote is not found verbatim (ignoring punctuation) in the cited or any passage.
export function groundAnalysis(raw: PublicationAnalysis, passages: string[]): { analysis: PublicationAnalysis; discarded: number } {
  const normalized = passages.map(norm);
  let discarded = 0;
  const keep = <T extends Grounded>(items: T[] | undefined): T[] => (items ?? []).flatMap(item => {
    const q = norm(item.quote ?? '');
    if (q.length < 12) { discarded++; return []; }
    const cited = normalized[item.block];
    if (cited?.includes(q)) return [item];
    const found = normalized.findIndex(p => p.includes(q));
    if (found >= 0) return [{ ...item, block: found }];
    discarded++; return [];
  });
  const analysis: PublicationAnalysis = { ...raw, headline: raw.headline ?? '', training_suitable: raw.training_suitable ?? 'no', training_reason: raw.training_reason ?? '' };
  for (const key of LIST_KEYS) (analysis as Record<string, unknown>)[key] = keep(raw[key] as Grounded[]);
  return { analysis, discarded };
}
