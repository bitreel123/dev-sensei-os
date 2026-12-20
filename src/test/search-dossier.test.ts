import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { detectDesign, detectSample, dossierFlags, dossierRow, dossierSummary } from '../lib/search-dossier';
import type { AnalysisResult, PublicationAnalysis } from '../lib/publication-analysis';

const g = (quote: string) => ({ quote, block: 0 });
const base: PublicationAnalysis = { headline: 'Dapagliflozin trial.', findings: [], anatomy: [], pathogens: [], mechanism: [], cases: [], molecular: [], biotech: [], drugs: [], triples: [], overview: [], training_suitable: 'yes', training_reason: '' };
const result = (analysis: PublicationAnalysis, passages: string[], discarded = 0): AnalysisResult => ({ analysis, model: null, generated_at: '2026-01-01T00:00:00Z', discarded, passages, error: null });
const trialText = ['In this randomized, double-blind trial, 4304 patients received dapagliflozin 10 mg or placebo. The primary outcome fell.'];
const drug = (name: string, comparator: string) => ({ ...g('4304 patients received dapagliflozin 10 mg or placebo'), name, drug_class: 'SGLT2 inhibitor', mechanism: 'Not stated', stage: 'Phase 3', outcome: 'Lower risk', comparator, adverse_effects: 'Not stated' });

test('study type comes from the title first and carries its source sentence', () => {
  assert.equal(detectDesign('Statins and stroke: a retrospective cohort study', ['A previous meta-analysis disagreed.'])?.label, 'Cohort study');
  const fromText = detectDesign('Dapagliflozin in kidney disease', trialText);
  assert.equal(fromText?.label, 'Randomised controlled trial');
  assert.equal(fromText?.quote, 'In this randomized, double-blind trial, 4304 patients received dapagliflozin 10 mg or placebo.');
  assert.equal(detectDesign('Ketoacidosis on dapagliflozin', ['Background.', 'We report a 72-year-old woman without diabetes.'])?.label, 'Case report or series');
  assert.equal(detectDesign('Building capacity for mental health care', ['A randomized controlled trial among refugees evaluated a treatment [8].', 'Earlier, a cohort study found benefit.']), null);
  assert.equal(detectDesign('An editorial', ['Opinions differ.']), null);
});
test('group size is read from the text and never from a disease name', () => {
  assert.deepEqual(detectSample(trialText), { count: 4304, label: '4304 patients', quote: trialText[0]?.split(' The primary')[0] });
  assert.equal(detectSample(['COVID-19 patients were described.']), null);
  assert.equal(detectSample(['We enrolled adults (n = 1,250) at two sites.'])?.count, 1250);
  assert.equal(detectSample(['This study randomized 80 (79 included in final analysis) individuals.'])?.count, 80);
  assert.equal(detectSample(['In this analysis we used a database of more than 28 million adults.']), null);
  assert.equal(detectSample(['A trial enrolled 900 patients [4]. We describe one woman.']), null);
});
test('a paper without a saved analysis is listed as not read, with no invented cells', () => {
  const row = dossierRow('a', 'Pending paper', null);
  assert.equal(row.analysed, false);
  assert.deepEqual([row.design, row.sample, row.drugs, row.findings], [null, null, [], []]);
  assert.deepEqual(dossierFlags(row), []);
});
test('a teaching study never shows a treatment and is flagged', () => {
  const teaching = { ...base, drugs: [drug('Simulation curriculum', 'Lectures')] };
  const row = dossierRow('b', 'Simulation teaching', result(teaching, ['Pharmacy students attended a simulation curriculum with lectures in the classroom.']));
  assert.deepEqual(row.drugs, []);
  assert.ok(dossierFlags(row).includes('Teaching study: results describe learners, not patients'));
});
test('cautions flag small groups, missing comparisons and removed statements', () => {
  const small = dossierRow('c', 'Pilot', result({ ...base, drugs: [drug('Dapagliflozin', 'Not stated')] }, ['In this open-label study, 12 patients received dapagliflozin 10 mg daily.'], 2));
  assert.deepEqual(dossierFlags(small), ['Small group', 'No comparison group stated', '2 unverifiable statements removed']);
  const trial = dossierRow('d', 'Trial', result({ ...base, drugs: [drug('Dapagliflozin', 'Placebo')] }, trialText));
  assert.deepEqual(dossierFlags(trial), []);
});
test('the summary counts treatments once per paper and points at reference numbers', () => {
  const trial = dossierRow('d', 'Trial', result({ ...base, findings: [{ ...g('The primary outcome fell.'), finding: 'Risk fell' }], drugs: [drug('Dapagliflozin', 'Placebo'), drug('dapagliflozin', 'Placebo')] }, trialText, 1));
  const summary = dossierSummary([dossierRow('a', 'Pending', null), trial, trial]);
  assert.equal(summary.analysed, 2);
  assert.deepEqual(summary.treatments, [{ name: 'Dapagliflozin', refs: [2, 3] }]);
  assert.deepEqual(summary.designs, [{ label: 'Randomised controlled trial', refs: [2, 3] }]);
  assert.equal(summary.quotes, 6);
  assert.equal(summary.dropped, 2);
});
