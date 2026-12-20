import type { EvidenceEntry } from './health-evidence';
import { reusableLicense, type ArticleContent } from './health-article';
import { applyScopeGuard, ENGINE_NAME, isTrainingSuitable, LIST_KEYS, trainingGate, type AnalysisResult } from './publication-analysis';
import { validateTrainingRecords, type TrainingRecord } from './training-validation';

export type BundlePaper = { entry: EvidenceEntry; content: ArticleContent | null; result: AnalysisResult | null };
export type DatasetRecord = { task: string; quote: string; block: number; evidence_passage: string; fields: Record<string, string | number>; provenance: Record<string, string | null> };
export function paperTrainingRecords({ entry, content, result }: BundlePaper): DatasetRecord[] {
  if (!content?.complete || !reusableLicense(`${content.license ?? ''} ${content.licenseUrl ?? ''}`) || !result?.analysis || result.error || !isTrainingSuitable(result.analysis)) return [];
  const provenance = { publication_id: entry.id, title: entry.title, authors: entry.authors, doi: entry.doi, pmcid: entry.pmcid ?? null, source: entry.source, source_url: entry.source_url, published_at: entry.published_at, license: content.license, license_url: content.licenseUrl, extracted_by: ENGINE_NAME, extracted_at: result.generated_at, review_status: 'unreviewed', training_rights: 'unassessed', schema_version: '1.0' };
  const records: DatasetRecord[] = LIST_KEYS.flatMap(key => result.analysis?.[key].flatMap(item => {
    const passage = result.passages[item.block] ?? '';
    // The export requires a literal quote, not merely punctuation-insensitive matching.
    if (item.quote.length < 12 || !passage.includes(item.quote)) return [];
    const fields: Record<string, string | number> = Object.fromEntries(Object.entries(item).filter(([name, v]) => name !== 'quote' && name !== 'block' && (typeof v !== 'string' || v.trim())));
    return [{ fields, task: key, quote: item.quote, block: item.block, evidence_passage: passage, provenance }];
  }) ?? []);
  const failures = new Set(validateTrainingRecords(records).failures.map(f => f.index));
  return records.filter((_, index) => !failures.has(index));
}
export function buildDatasetBundle(papers: BundlePaper[]) {
  const unique = [...new Map(papers.map(p => [p.entry.id, p])).values()];
  const skipped: { id: string; title: string; reason: string }[] = [];
  const records = unique.flatMap(paper => {
    const rows = paperTrainingRecords(paper);
    if (!rows.length) skipped.push({ id: paper.entry.id, title: paper.entry.title, reason: !paper.result?.analysis ? 'Open the publication to complete its analysis.' : 'No eligible, quote-checked records with permitted reuse terms.' });
    return rows;
  });
  return { records, skipped, paperCount: unique.length - skipped.length };
}
export const csvCell = (value: unknown) => {
  const text = typeof value === 'object' ? JSON.stringify(value) : String(value ?? '');
  return `"${(/^[\s]*[=+\-@]/.test(text) ? `'${text}` : text).replace(/"/g, '""')}"`;
};
export function serializeDatasetBundle(records: TrainingRecord[], format: 'jsonl' | 'csv'): string {
  if (format === 'jsonl') return records.map(record => JSON.stringify(record)).join('\n');
  const columns = [...new Set(records.flatMap(record => Object.keys(record)))];
  return [columns.map(csvCell).join(','), ...records.map(record => columns.map(key => csvCell(record[key])).join(','))].join('\r\n');
}
// Dataset builder: the record types a user can keep in an export.
export const RECORD_TYPES: Record<typeof LIST_KEYS[number], string> = { findings: 'Key findings', triples: 'Knowledge triples', drugs: 'Drugs & interventions', pathogens: 'Pathogens', anatomy: 'Body structures', mechanism: 'Mechanism steps', cases: 'Cases', molecular: 'Molecular data', biotech: 'Biotech methods', overview: 'Overview sections' };
export function filterRecordTypes<T extends { task: string }>(records: T[], types: readonly string[]): T[] {
  const allowed = new Set(types);
  return records.filter(record => allowed.has(record.task));
}
// Side-by-side comparison of saved papers, built only from their saved, scope-guarded analyses.
export type ComparisonRow = { id: string; title: string; analysed: boolean; gate: string; interventions: string[]; pathogens: string[]; structures: string[]; findings: number; triples: number; topFinding: string };
const distinct = (names: string[]) => names.map(n => n.trim()).filter((n, i, all) => n && all.findIndex(other => other.toLowerCase() === n.toLowerCase()) === i).slice(0, 6);
export function comparePapers(papers: { id: string; title: string; result: AnalysisResult | null }[]): ComparisonRow[] {
  return papers.map(({ id, title, result }) => {
    const guarded = result ? applyScopeGuard(result) : null;
    const a = guarded?.analysis ?? null;
    return { id, title, analysed: !!a, gate: (guarded && trainingGate(guarded)?.label) || 'Not analysed yet', interventions: distinct(a?.drugs.map(d => d.name) ?? []), pathogens: distinct(a?.pathogens.map(x => x.name) ?? []), structures: distinct(a?.anatomy.map(x => x.structure) ?? []), findings: a?.findings.length ?? 0, triples: a?.triples.length ?? 0, topFinding: a?.findings[0]?.finding ?? '' };
  });
}
