import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { comparePapers, filterRecordTypes } from '../lib/dataset-bundle';
import { bodyRegion } from '../lib/body-regions';
import { moleculeName, parseCompound } from '../lib/molecule';
import type { AnalysisResult, PublicationAnalysis } from '../lib/publication-analysis';

const g = (n: number) => ({ quote: `Dapagliflozin lowered the risk in group ${n}.`, block: 0 });
const drug = (name: string, n: number) => ({ name, drug_class: '', mechanism: '', stage: '', outcome: '', comparator: '', adverse_effects: '', ...g(n) });
const analysis: PublicationAnalysis = { headline: '', findings: [1, 2, 3].map(n => ({ finding: `Finding ${n}`, ...g(n) })), anatomy: [{ structure: 'Kidney', system: 'Renal', level: 'organ', role: '', effect: '', ...g(1) }], pathogens: [], mechanism: [], cases: [], molecular: [], biotech: [], drugs: [drug('Dapagliflozin', 1), drug('dapagliflozin', 2)], triples: [], overview: [], training_suitable: 'yes', training_reason: '' };
const result = (a: PublicationAnalysis, passages: string[]): AnalysisResult => ({ analysis: a, model: null, generated_at: '2026-12-19', discarded: 0, passages, error: null });

test('the dataset builder keeps only the record types the user ticked', () => {
  const records = [{ task: 'findings' }, { task: 'drugs' }, { task: 'triples' }, { task: 'drugs' }];
  assert.deepEqual(filterRecordTypes(records, ['drugs']), [{ task: 'drugs' }, { task: 'drugs' }]);
  assert.deepEqual(filterRecordTypes(records, []), []);
});
test('comparison lists each paper once with its gate, de-duplicated drugs and structures', () => {
  const [trial, pending] = comparePapers([{ id: 'a', title: 'Trial', result: result(analysis, ['Patients received dapagliflozin 10 mg or placebo.']) }, { id: 'b', title: 'Pending', result: null }]);
  assert.equal(trial?.gate, 'AI training suitable: Yes');
  assert.deepEqual(trial?.interventions, ['Dapagliflozin']);
  assert.deepEqual(trial?.structures, ['Kidney']);
  assert.equal(trial?.findings, 3);
  assert.equal(pending?.analysed, false);
  assert.equal(pending?.gate, 'Not analysed yet');
});
test('comparison never shows a teaching method as a drug', () => {
  const teaching = { ...analysis, drugs: [drug('Simulation curriculum', 1)] };
  const [row] = comparePapers([{ id: 'c', title: 'Teaching', result: result(teaching, ['Pharmacy students attended a simulation curriculum with lectures in the classroom.']) }]);
  assert.deepEqual(row?.interventions, []);
  assert.equal(row?.gate, 'Excluded from training: Non-clinical');
});
test('named structures are grouped into the right body region', () => {
  assert.equal(bodyRegion('Left ventricle', 'Cardiovascular'), 'chest');
  assert.equal(bodyRegion('Heart'), 'chest');
  assert.equal(bodyRegion('Hippocampus', 'Nervous'), 'head');
  assert.equal(bodyRegion('Proximal tubule', 'Renal'), 'abdomen');
  assert.equal(bodyRegion('Bladder'), 'pelvis');
  assert.equal(bodyRegion('Femur'), 'limbs');
  assert.equal(bodyRegion('T cells', 'Immune'), 'whole');
});
test('only single named compounds are looked up for a structure', () => {
  assert.equal(moleculeName('Dapagliflozin 10 mg once daily'), 'Dapagliflozin');
  assert.equal(moleculeName('Empagliflozin (Jardiance)'), 'Empagliflozin');
  assert.equal(moleculeName('Placebo'), null);
  assert.equal(moleculeName('Standard care'), null);
  assert.equal(moleculeName('BCG vaccine'), null);
});
test('a reference compound is parsed, centred and bonded by atom id', () => {
  const m = parseCompound({ PC_Compounds: [{ id: { id: { cid: 962 } }, atoms: { aid: [1, 2, 3], element: [8, 1, 1] }, bonds: { aid1: [1, 1], aid2: [2, 3], order: [1, 1] }, coords: [{ aid: [1, 2, 3], conformers: [{ x: [0, 3, -3], y: [0, 3, 3], z: [0, 0, 0] }] }] }] }, 'water', 3);
  assert.equal(m?.cid, 962);
  assert.deepEqual(m?.bonds, [{ a: 0, b: 1, order: 1 }, { a: 0, b: 2, order: 1 }]);
  assert.equal(m?.atoms.reduce((sum, atom) => sum + atom.y, 0), 0);
  assert.equal(parseCompound({ Fault: {} }, 'x', 3), null);
});
