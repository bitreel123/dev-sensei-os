import { ENGINE_NAME, applyScopeGuard, groundAnalysis, publicationPassages, type AnalysisResult, type PublicationAnalysis } from './publication-analysis';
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
    overview: obj(['heading', 'text']),
    conclusions: obj(['conclusion']),
    training_suitable: S,
    training_reason: S,
  },
  required: ['headline', 'findings', 'anatomy', 'pathogens', 'mechanism', 'cases', 'molecular', 'biotech', 'drugs', 'triples', 'overview', 'conclusions', 'training_suitable', 'training_reason'],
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
- drugs: only therapeutic agents given to patients or study subjects (small-molecule drugs, biologics, vaccines, antibodies, gene or cell therapies); stage = trial phase or use status as stated; comparator = what it was compared with. NEVER list teaching methods, curricula, simulations, lectures, training programmes, software, surveys, policies or care-delivery/management changes as drugs, even when the publication is about pharmacology or medicine.
- Educational and non-clinical outcomes (exam or test scores, knowledge retention, learner confidence, satisfaction, attendance, workflow metrics) are NOT treatment efficacy: never describe them as efficacy, clinical benefit or a trial_result about a drug, and never write triples linking them to efficacy, treatment or patient outcomes.
- triples: subject-relation-object facts suitable for AI training (e.g. "remdesivir" "reduced" "time to recovery"); evidence_type is one of observation|trial_result|association|recommendation|definition.
- findings: the key MEASURED or observed results of the publication, 3-8 items. headline: one neutral sentence summarising the publication.
- Measured results versus authors' conclusions: findings and triples state only what their quote alone establishes, never more strongly than the quote. A result of "no (statistically) significant difference" must be written as exactly that; never as equivalent, comparable, similar, the same or "as effective as". Never quote the authors' concluding or interpretive sentences in findings or triples.
- conclusions: what the AUTHORS conclude, interpret or recommend (typically the Conclusions or Discussion text, or sentences such as "these data suggest", "was found to be as effective as"). Each has "conclusion" (a faithful restatement attributed to the authors) and a verbatim quote. Empty when the passages contain none.
- In headline and overview, report measured results in the same strength as the passages and attribute interpretation explicitly ("the authors conclude that ...").
- overview: an in-depth report of the publication written as 6-10 sections (e.g. Background, What was studied, Methods, Main results, Body and disease impact, Interventions, Limitations, Implications). Each "text" is 90-160 words of plain explanatory prose using ONLY facts stated in the passages; the whole overview must total at least 600 words when the passages contain enough material, otherwise as long as the material honestly allows. Each section carries one supporting verbatim quote.
- training_suitable: "yes" only if the publication contains concrete empirical, clinical or mechanistic facts that yield reliable training records; "no" for medical-education, teaching, curriculum or survey-of-learners studies, opinion, editorials, announcements, very short notices or text with too few verifiable facts. training_reason: one sentence explaining the decision.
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
      if (!res.ok) { console.error(`analysis model ${model} failed`, res.status, (await res.text()).slice(0, 300)); continue; }
      const json = await res.json() as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
      const text = json.candidates?.[0]?.content?.parts?.map(p => p.text ?? '').join('') ?? '';
      const raw = JSON.parse(text) as PublicationAnalysis;
      const { analysis, discarded } = groundAnalysis(raw, passages);
      return applyScopeGuard({ analysis, model: ENGINE_NAME, generated_at, discarded, passages, error: null });
    } catch (error) { console.error(`analysis model ${model} error`, error); }
  }
  return empty('The analysis could not be generated right now. Please try again.');
}
