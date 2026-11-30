import { groundAnalysis, publicationPassages, type AnalysisResult, type PublicationAnalysis } from './publication-analysis';
import type { EvidenceEntry } from './health-evidence';
import type { ArticleContent } from './health-article';

const MODELS = ['gemini-3.5-flash', 'gemini-2.5-flash'] as const;
const S = { type: 'STRING' } as const;
const obj = (fields: string[]) => ({ type: 'ARRAY', items: { type: 'OBJECT', properties: { ...Object.fromEntries([...fields, 'quote'].map(f => [f, S])), block: { type: 'INTEGER' } }, required: [...fields, 'quote', 'block'] } });
const schema = {
  type: 'OBJECT',
  properties: {
    headline: S,
    findings: obj(['finding']),
    anatomy: obj(['structure', 'system', 'level', 'role', 'effect']),
    pathogens: obj(['name', 'kind', 'morphology', 'entry_route', 'target']),
    mechanism: obj(['step', 'description']),
    cases: obj(['period', 'year', 'location', 'count', 'what_happened', 'response']),
    molecular: obj(['category', 'name', 'value', 'context']),
    biotech: obj(['technology', 'application']),
    drugs: obj(['name', 'drug_class', 'mechanism', 'stage', 'outcome', 'comparator', 'adverse_effects']),
    triples: obj(['subject', 'relation', 'object', 'evidence_type']),
  },
  required: ['headline', 'findings', 'anatomy', 'pathogens', 'mechanism', 'cases', 'molecular', 'biotech', 'drugs', 'triples'],
};
const SYSTEM = `You are a biomedical evidence extractor. You read ONE publication split into numbered passages and return structured records.
Rules:
- Extract ONLY what the passages explicitly state. Never add outside knowledge, typical values, or assumptions.
- Every item must include "quote": an exact, contiguous, verbatim substring (12-300 characters) copied from the passage, and "block": that passage's number.
- When a field is not stated in the publication write "Not stated". Never guess years, counts, drug phases or mechanisms.
- anatomy: every organ, tissue, cell type or molecular structure the publication discusses. level is one of organ|tissue|cell|molecule. role = why it matters in this publication; effect = the stated effect on it.
- pathogens: kind is virus|bacterium|parasite|fungus|prion|other. morphology/entry_route/target only if stated.
- mechanism: ordered steps of how the condition develops or spreads, as stated.
- cases: period is previous|current. Outbreaks, case series, case counts, incidents with year and location.
- molecular: category is assay|biomarker|gene|protein|variant|measurement; value includes units as written.
- biotech: platforms, sequencing, vaccines technology, diagnostics, models used.
- drugs: every drug, vaccine, antibody or intervention; stage = trial phase or use status as stated; comparator = what it was compared with.
- triples: subject-relation-object facts suitable for AI training (e.g. "remdesivir" "reduced" "time to recovery"); evidence_type is one of observation|trial_result|association|recommendation|definition.
- findings: the key findings of the publication, 3-8 items. headline: one neutral sentence summarising the publication.
Return empty arrays where nothing applies.`;

export async function analyzePublication(entry: EvidenceEntry, content: ArticleContent | null): Promise<AnalysisResult> {
  const passages = publicationPassages(entry.summary, content);
  const generated_at = new Date().toISOString();
  const empty = (error: string): AnalysisResult => ({ analysis: null, model: null, generated_at, discarded: 0, passages, error });
  const apiKey = process.env['GEMINI_API_KEY'];
  if (!apiKey) return empty('The analysis service is not configured.');
  if (!passages.length) return empty('This publication has no text to analyse.');
  let budget = 150_000;
  const numbered = passages.map((p, i) => `[${i}] ${p}`).filter(p => (budget -= p.length) > 0).join('\n');
  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: SYSTEM }] },
    contents: [{ role: 'user', parts: [{ text: `Title: ${entry.title}\n\nPassages:\n${numbered}` }] }],
    generationConfig: { temperature: 0, responseMimeType: 'application/json', responseSchema: schema, maxOutputTokens: 32000 },
  });
  for (const model of MODELS) {
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey }, body });
      if (!res.ok) { console.error(`Gemini ${model} failed`, res.status, (await res.text()).slice(0, 300)); continue; }
      const json = await res.json() as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
      const text = json.candidates?.[0]?.content?.parts?.map(p => p.text ?? '').join('') ?? '';
      const raw = JSON.parse(text) as PublicationAnalysis;
      const { analysis, discarded } = groundAnalysis(raw, passages);
      return { analysis, model, generated_at, discarded, passages, error: null };
    } catch (error) { console.error(`Gemini ${model} error`, error); }
  }
  return empty('The analysis could not be generated right now. Please try again.');
}
