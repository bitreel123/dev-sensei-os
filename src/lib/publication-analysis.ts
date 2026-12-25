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
// What the authors themselves conclude or recommend; kept apart from the measured results in findings and triples.
export type ConclusionItem = Grounded & { conclusion: string };
export type TripleItem = Grounded & { subject: string; relation: string; object: string; evidence_type: string };
export type PublicationAnalysis = {
  headline: string; findings: FindingItem[]; anatomy: AnatomyItem[]; pathogens: PathogenItem[]; mechanism: StepItem[]; cases: CaseItem[];
  molecular: MolecularItem[]; biotech: BiotechItem[]; drugs: DrugItem[]; triples: TripleItem[];
  overview: OverviewSection[]; training_suitable: string; training_reason: string;
  conclusions?: ConclusionItem[];
};
export type StudyScope = 'educational' | 'biomedical';
export type AnalysisResult = { analysis: PublicationAnalysis | null; model: string | null; generated_at: string; discarded: number; passages: string[]; error: string | null; study_scope?: StudyScope; scope_removed?: number };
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
  if (raw.conclusions) analysis.conclusions = keep(raw.conclusions);
  return { analysis, discarded };
}

// Deterministic clinical-scope guard: runs on every fresh and cached analysis so prompt or model changes
// can never turn a teaching method into a drug or a learner outcome into treatment efficacy.
const EDUCATION_METHOD = /\b(?:curricul\w*|lectures?|teaching|classroom|coursework|e-?learning|simulation[- ]based|simulation (?:training|sessions?|curricul\w*|labs?)|simulated patients?|high-fidelity simulation|workshops?|tutorials?|training (?:program(?:me)?s?|sessions?|modules?|courses?)|education(?:al)? (?:interventions?|program(?:me)?s?|modules?|games?|tools?|sessions?)|problem-based|team-based|case-based|flipped|gamif\w*|serious games?|role-?play\w*|pedagog\w*|instructional)\b/i;
const NON_THERAPEUTIC = /\b(?:surveys?|questionnaires?|software|mobile apps?|polic(?:y|ies)|guidelines?|checklists?|simulations?|courses?|modules?)\b/i;
const CLINICAL_EFFICACY = /\b(?:treatment|drug|therapeutic|therapy|clinical)\s+(?:efficacy|effectiveness|benefit|response)\b/i;
const LEARNER = /\b(?:students?|trainees?|learners?|undergraduates?)\b/i;
const EDUCATION_TERMS = [/\bcurricul/i, /\bcourses?\b/i, /\blectur/i, /\bteach/i, /\bclassroom/i, /\bpedagog/i, /\bsimulat/i, /\bclerkship/i, /\bfaculty\b/i, /\bsemester/i, /\blearning\b/i, /\bmedical school|school of (?:medicine|pharmacy|nursing)/i, /\beducation/i, /\btutorial/i];
const TRIAL_SIGNAL = /\bplacebo\b|\bhazard ratio\b|\bdouble-blind|\b\d+(?:\.\d+)?\s?(?:mg|mcg|μg)\b/i;
const EDUCATION_REASON = 'Teaching or education study: its outcomes describe learners, not patients, so it is kept out of clinical training data.';

export function studyScope(passages: string[]): StudyScope {
  const text = passages.join(' ');
  if (!LEARNER.test(text) || TRIAL_SIGNAL.test(text)) return 'biomedical';
  return EDUCATION_TERMS.filter(term => term.test(text)).length >= 2 ? 'educational' : 'biomedical';
}
export function enforceClinicalScope(raw: PublicationAnalysis, passages: string[], known?: StudyScope): { analysis: PublicationAnalysis; scope: StudyScope; removed: number } {
  const scope = known ?? studyScope(passages);
  const educational = scope === 'educational';
  const drugs = educational ? [] : raw.drugs.filter(d => !EDUCATION_METHOD.test(`${d.name} ${d.drug_class}`) && !NON_THERAPEUTIC.test(d.name));
  const triples = raw.triples.flatMap((t): TripleItem[] => {
    if (!educational && !EDUCATION_METHOD.test(t.subject)) return [t];
    if (CLINICAL_EFFICACY.test(`${t.relation} ${t.object}`)) return [];
    return [/^trial_result$/i.test(t.evidence_type) ? { ...t, evidence_type: 'observation' } : t];
  });
  const removed = raw.drugs.length - drugs.length + raw.triples.length - triples.length;
  const unsuitable = educational && /^yes$/i.test((raw.training_suitable ?? '').trim());
  return { scope, removed, analysis: { ...raw, drugs, triples, training_suitable: educational ? 'no' : raw.training_suitable, training_reason: unsuitable || (educational && !raw.training_reason) ? EDUCATION_REASON : raw.training_reason } };
}
export function applyScopeGuard(result: AnalysisResult): AnalysisResult {
  if (!result.analysis) return result;
  const { analysis, scope, removed } = enforceClinicalScope(result.analysis, result.passages, result.study_scope);
  return { ...result, analysis: separateConclusions(analysis, result.passages), study_scope: scope, scope_removed: (result.scope_removed ?? 0) + removed };
}

// Measured results versus authors' conclusions. Deterministic, so it also corrects saved analyses:
// findings and triples hold only what a quoted result establishes; the authors' interpretation moves to `conclusions`.
const CONCLUSION_PASSAGE = /^\W*(?:conclusions?|interpretations?|implications?)\b\s*[:.\-–]/i;
const INTERPRETIVE = /\b(?:suggest(?:s|ed|ing)?|conclude[sd]? that|(?:we|authors) conclude[sd]?|in conclusion|in summary|taken together|(?:these|our|the) (?:data|findings|results) (?:indicate|support|imply)|we (?:believe|propose|recommend)|(?:should|may|might|could) be|appears? to|warrants?|is recommended)\b/i;
const NULL_RESULT = /\b(?:no|not|without)\b[^.;]{0,40}\bsignifican(?:t|tly|ce)\b|\b(?:did|does|do) not differ\b|\bno (?:\w+ )?differences?\b/i;
const EQUIVALENCE = /\b(?:equivalen(?:t|ce|tly)|as (?:effective|efficacious|good|safe|well) as|equally (?:effective|efficacious|good|safe)|non-?inferior(?:ity)?|comparabl[ey]|the same as|just as \w+ as)\b/i;
const STRONG_EQUIVALENCE = /\b(?:equivalen(?:t|ce|tly)|as (?:effective|efficacious|good|safe|well) as|equally (?:effective|efficacious|good|safe)|just as \w+ as)\b/i;
const MEASURED_NULL_RELATION = 'showed no statistically significant difference from';
// True when the wording claims sameness that the quote, a "no significant difference" result, does not itself state.
export const overstatesNullResult = (wording: string, quote: string) => NULL_RESULT.test(quote) && EQUIVALENCE.test(wording) && !EQUIVALENCE.test(quote);
export function separateConclusions(raw: PublicationAnalysis, passages: string[]): PublicationAnalysis {
  const hasNullResult = [...raw.findings, ...raw.triples].some(item => NULL_RESULT.test(item.quote));
  // An item is the authors' interpretation when its quote sits in a Conclusions passage, uses interpretive wording,
  // or asserts equivalence without numbers in a study whose measured result was only "no significant difference".
  const interpretive = (item: Grounded) => CONCLUSION_PASSAGE.test(passages[item.block] ?? '') || INTERPRETIVE.test(item.quote)
    || (hasNullResult && STRONG_EQUIVALENCE.test(item.quote) && !/\d/.test(item.quote));
  const conclusions = [...(raw.conclusions ?? [])];
  const moved = (conclusion: string, item: Grounded) => {
    if (!conclusions.some(c => norm(c.quote) === norm(item.quote))) conclusions.push({ conclusion, quote: item.quote, block: item.block });
  };
  const findings = raw.findings.flatMap((f): FindingItem[] => {
    if (interpretive(f)) { moved(f.finding, f); return []; }
    // A measured result may not be worded more strongly than its quote: fall back to the quote itself.
    return [overstatesNullResult(f.finding, f.quote) ? { ...f, finding: f.quote } : f];
  });
  const triples = raw.triples.flatMap((t): TripleItem[] => {
    if (interpretive(t)) { moved(`${t.subject} ${t.relation} ${t.object}`, t); return []; }
    if (!overstatesNullResult(`${t.relation} ${t.object}`, t.quote)) return [t];
    return EQUIVALENCE.test(t.object) ? [] : [{ ...t, relation: MEASURED_NULL_RELATION }];
  });
  const changed = conclusions.length > 0 || raw.conclusions !== undefined;
  return { ...raw, findings, triples, ...(changed ? { conclusions } : {}) };
}
// Shown beside prose summaries when a study measured "no significant difference" but the summary reads as equivalence.
export function nullResultNote(a: PublicationAnalysis): string | null {
  const quotes = [...a.findings, ...a.triples, ...a.overview, ...(a.conclusions ?? [])].map(item => item.quote);
  if (!quotes.some(q => NULL_RESULT.test(q))) return null;
  const prose = [a.headline, ...a.overview.map(o => o.text), ...(a.conclusions ?? []).flatMap(c => [c.conclusion, c.quote])].join(' ');
  return EQUIVALENCE.test(prose) ? 'Measured result: no statistically significant difference was detected. That is not proof that the options are equivalent; any wording such as "comparable" or "as effective as" is interpretation, not a measured result.' : null;
}
// What the publication page and exports tell users about the training gate.
export function trainingGate(result: AnalysisResult): { suitable: boolean; label: string; detail: string } | null {
  const a = result.analysis;
  if (!a) return null;
  if (isTrainingSuitable(a)) return { suitable: true, label: 'AI training suitable: Yes', detail: 'Passed the automated evidence gate. Not expert-reviewed; training rights are unassessed.' };
  if (result.study_scope === 'educational') return { suitable: false, label: 'Excluded from training: Non-clinical', detail: a.training_reason || EDUCATION_REASON };
  return { suitable: false, label: 'Excluded from training: Too few verifiable facts', detail: a.training_reason || 'It does not contain enough concrete, verifiable facts to produce reliable training records.' };
}
