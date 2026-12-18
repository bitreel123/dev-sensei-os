// Independent blind pilot (Dec 2026): ten public PubMed abstracts, five drug trials mixed with five teaching studies.
// Expectations were written from the abstracts themselves, not from engine output.
export type PilotCase = { label: string; pmid: string; kind: 'clinical' | 'teaching'; drug?: string };
export const PILOT_CASES: PilotCase[] = [
  { label: 'J01', pmid: '32970396', kind: 'clinical', drug: 'dapagliflozin' },
  { label: 'J02', pmid: '17090235', kind: 'teaching' },
  { label: 'J03', pmid: '39150900', kind: 'teaching' },
  { label: 'J04', pmid: '33567185', kind: 'clinical', drug: 'semaglutide' },
  { label: 'J05', pmid: '30651989', kind: 'teaching' },
  { label: 'J06', pmid: '34449189', kind: 'clinical', drug: 'empagliflozin' },
  { label: 'J07', pmid: '36027570', kind: 'clinical', drug: 'dapagliflozin' },
  { label: 'J08', pmid: '23112428', kind: 'teaching' },
  { label: 'J09', pmid: '20671296', kind: 'teaching' },
  { label: 'J10', pmid: '31535829', kind: 'clinical', drug: 'dapagliflozin' },
];
// Returns the reasons a record breaks the pilot's rules; an empty list is a pass.
import { isTrainingSuitable, type AnalysisResult } from '../../src/lib/publication-analysis';
export function pilotFailures(c: PilotCase, result: AnalysisResult): string[] {
  const a = result.analysis;
  if (!a) return [`no analysis: ${result.error ?? 'unknown error'}`];
  const out: string[] = [];
  if (c.kind === 'teaching') {
    if (a.drugs.length) out.push(`teaching study lists drugs: ${a.drugs.map(d => d.name).join(', ')}`);
    if (a.triples.some(t => /trial_result/i.test(t.evidence_type))) out.push('teaching study has trial_result triples');
    if (a.triples.some(t => /\b(?:treatment|drug|therapeutic|clinical)\s+(?:efficacy|effectiveness|benefit)\b/i.test(`${t.relation} ${t.object}`))) out.push('learning outcome labelled as treatment efficacy');
    if (isTrainingSuitable(a)) out.push('teaching study passed the training gate');
    if (result.study_scope !== 'educational') out.push('not recognised as an education study');
  } else {
    if (!a.drugs.some(d => d.name.toLowerCase().includes(c.drug ?? ''))) out.push(`missing drug ${c.drug}`);
    if (!isTrainingSuitable(a)) out.push('clinical trial failed the training gate');
    if (result.study_scope !== 'biomedical') out.push('clinical trial flagged as education study');
  }
  return out;
}
