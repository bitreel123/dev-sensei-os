import { applyScopeGuard, LIST_KEYS, trainingGate, type AnalysisResult } from './publication-analysis';

// Search evidence review: one row per publication, assembled only from that paper's quote-checked analysis.
// Nothing here is written by a model across papers, so every statement keeps the sentence it came from.
export const DOSSIER_SIZE = 6;
export type Cited = { label: string; quote: string };
export type DossierFinding = { text: string; quote: string };
export type DossierDrug = { name: string; outcome: string; comparator: string; stage: string; quote: string };
export type DossierRow = {
  id: string; analysed: boolean; error: string; headline: string; design: Cited | null; sample: (Cited & { count: number }) | null;
  drugs: DossierDrug[]; pathogens: string[]; structures: string[]; findings: DossierFinding[];
  gate: string; educational: boolean; quotes: number; dropped: number;
};

const DESIGNS: [string, RegExp][] = [
  ['Meta-analysis', /\bmeta-?analys[ie]s\b/i],
  ['Systematic review', /\bsystematic(?:ally)? review/i],
  ['Randomised controlled trial', /\brandomi[sz]ed\b[^.]{0,60}\b(?:trial|study)\b|\bRCT\b|\brandomly assigned\b/i],
  ['Clinical trial', /\bphase\s+(?:[1-4]|i{1,3}|iv)\b[^.]{0,40}\b(?:trial|study)\b|\bclinical trial\b|\bopen-label\b|\bsingle-arm\b/i],
  ['Cohort study', /\bcohort\b/i],
  ['Case-control study', /\bcase[- ]control\b/i],
  ['Cross-sectional study', /\bcross[- ]sectional\b/i],
  ['Case report or series', /\bcase (?:report|series)\b|\bwe (?:report|present|describe) (?:a|an|the) (?:case\b|\d{1,3}-year-old)/i],
  ['Animal study', /\b(?:mice|mouse model|murine|rats|zebrafish)\b/i],
  ['Laboratory study', /\bin vitro\b|\bcell lines?\b/i],
  ['Qualitative study', /\bqualitative\b|\bsemi-structured interviews?\b/i],
  ['Review', /\b(?:narrative|scoping|literature) review\b|\bthis review\b|\bwe review(?:ed)?\b/i],
];
// Only the opening passages (abstract and introduction) are scanned.
const SCAN = 12;
const NOT_IN_PEOPLE = new Set(['Animal study', 'Laboratory study']);
const GROUP = /(?<![-–.,\d])\b(\d{1,3}(?:,\d{3})+|\d{2,7})(?!\s+(?:million|billion|thousand|hundred)\b)\s+(?:[a-z-]+\s+){0,2}?(patients|participants|subjects|children|adults|women|men|individuals|infants|people|persons|volunteers|students|respondents|residents|cases|mice|rats)\b|\bn\s*=\s*(\d[\d,]*)|\b(?:enrolled|recruited|randomi[sz]ed)\s+(\d[\d,]*)\b(?!\s*%)/i;

// A sentence counts only when the paper is describing itself: sentences that cite other work are skipped,
// so a trial mentioned in the background is never reported as this paper's study type or group.
const SELF = /\b(?:we|our|in this|this (?:study|trial|review|analysis|report|paper|article|work)|the present (?:study|trial|report)|a total of|were (?:enrolled|randomi[sz]ed|randomly assigned|recruited|included|analy[sz]ed|studied))\b/i;
const CITES = /\[\d[\d,\s–-]*\]|\bet al\b/i;
const ownSentences = (passages: string[]) => passages.slice(0, SCAN).flatMap(p => p.split(/(?<=[.!?])\s+/)).filter(s => SELF.test(s) && !CITES.test(s));
const firstDesign = (text: string) => {
  let best: { label: string; index: number } | null = null;
  for (const [label, pattern] of DESIGNS) {
    const index = text.search(pattern);
    if (index >= 0 && (!best || index < best.index)) best = { label, index };
  }
  return best?.label ?? null;
};
// The title is checked first, then the paper's own opening sentences; within a text the earliest study-type wording wins.
export function detectDesign(title: string, passages: string[]): Cited | null {
  for (const text of [title, ...ownSentences(passages)]) {
    const label = firstDesign(text);
    if (label) return { label, quote: text.trim().slice(0, 320) };
  }
  return null;
}
export function detectSample(passages: string[]): (Cited & { count: number }) | null {
  for (const text of ownSentences(passages)) {
    const match = GROUP.exec(text);
    const digits = match?.[1] ?? match?.[3] ?? match?.[4];
    if (!match || !digits) continue;
    const count = Number(digits.replace(/,/g, ''));
    if (!Number.isFinite(count) || count < 1) continue;
    return { count, label: match[2] ? `${digits} ${match[2].toLowerCase()}` : `n = ${digits}`, quote: text.trim().slice(0, 320) };
  }
  return null;
}
const stated = (value: string | undefined) => value && !/^not stated$/i.test(value.trim()) ? value.trim() : '';
const distinct = (names: string[]) => names.map(n => n.trim()).filter((n, i, all) => n && all.findIndex(other => other.toLowerCase() === n.toLowerCase()) === i).slice(0, 5);

export function dossierRow(id: string, title: string, result: AnalysisResult | null): DossierRow {
  const guarded = result ? applyScopeGuard(result) : null;
  const a = guarded?.analysis ?? null;
  const passages = guarded?.passages ?? [];
  const drugs = (a?.drugs ?? []).filter((d, i, all) => all.findIndex(o => o.name.toLowerCase() === d.name.toLowerCase()) === i).slice(0, 4)
    .map(d => ({ name: d.name, outcome: stated(d.outcome), comparator: stated(d.comparator), stage: stated(d.stage), quote: d.quote }));
  return {
    id, analysed: !!a, error: a ? '' : guarded?.error ?? '', headline: a?.headline ?? '',
    design: a ? detectDesign(title, passages) : null, sample: a ? detectSample(passages) : null,
    drugs, pathogens: distinct(a?.pathogens.map(p => p.name) ?? []), structures: distinct(a?.anatomy.map(s => s.structure) ?? []),
    findings: (a?.findings ?? []).slice(0, 3).map(f => ({ text: f.finding, quote: f.quote })),
    gate: (guarded && trainingGate(guarded)?.label) || '', educational: guarded?.study_scope === 'educational',
    quotes: a ? LIST_KEYS.reduce((sum, key) => sum + a[key].length, 0) : 0, dropped: guarded?.discarded ?? 0,
  };
}

// Automatic cautions a careful reader would raise. They describe the paper's text, not its scientific quality.
export function dossierFlags(row: DossierRow): string[] {
  if (!row.analysed) return [];
  const flags: string[] = [];
  if (row.educational) flags.push('Teaching study: results describe learners, not patients');
  if (row.design && NOT_IN_PEOPLE.has(row.design.label)) flags.push('Not tested in people');
  if (row.design?.label === 'Case report or series') flags.push('Individual cases, not a group comparison');
  if (!row.design) flags.push('Study type not detected');
  if (!row.sample) flags.push('Group size not found');
  else if (row.sample.count < 30) flags.push('Small group');
  if (row.drugs.length && row.drugs.every(d => !d.comparator)) flags.push('No comparison group stated');
  if (row.dropped > 0) flags.push(`${row.dropped} unverifiable statement${row.dropped === 1 ? '' : 's'} removed`);
  return flags;
}

export type DossierSummary = { analysed: number; quotes: number; dropped: number; designs: { label: string; refs: number[] }[]; treatments: { name: string; refs: number[] }[]; pathogens: { name: string; refs: number[] }[] };
// refs are 1-based positions in the reference list.
export function dossierSummary(rows: DossierRow[]): DossierSummary {
  const group = (pick: (row: DossierRow) => string[]) => {
    const found = new Map<string, { name: string; refs: number[] }>();
    rows.forEach((row, i) => { if (row.analysed) for (const name of pick(row)) { const key = name.toLowerCase(); const hit = found.get(key) ?? { name, refs: [] }; if (!hit.refs.includes(i + 1)) hit.refs.push(i + 1); found.set(key, hit); } });
    return [...found.values()].sort((x, y) => y.refs.length - x.refs.length);
  };
  const analysed = rows.filter(r => r.analysed);
  return {
    analysed: analysed.length, quotes: analysed.reduce((s, r) => s + r.quotes, 0), dropped: analysed.reduce((s, r) => s + r.dropped, 0),
    designs: group(r => [r.design?.label ?? 'Study type not detected']).map(d => ({ label: d.name, refs: d.refs })),
    treatments: group(r => r.drugs.map(d => d.name)), pathogens: group(r => r.pathogens),
  };
}
