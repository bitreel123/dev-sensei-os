import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { applyScopeGuard, enforceClinicalScope, isTrainingSuitable, studyScope, trainingGate, type PublicationAnalysis } from '../../lib/publication-analysis';
import { parsePublicationReference, referenceQuery } from '../../lib/publication-lookup';

const base: PublicationAnalysis = { headline: 'x', findings: [], anatomy: [], pathogens: [], mechanism: [], cases: [], molecular: [], biotech: [], drugs: [], triples: [], overview: [], training_suitable: 'yes', training_reason: '' };
const drug = (name: string, drug_class = 'Not stated') => ({ name, drug_class, mechanism: 'Not stated', stage: 'Not stated', outcome: 'improved', comparator: 'Not stated', adverse_effects: 'Not stated', quote: 'a quote long enough', block: 0 });
const triple = (subject: string, relation: string, object: string, evidence_type = 'trial_result') => ({ subject, relation, object, evidence_type, quote: 'a quote long enough', block: 0 });
const finding = (finding: string) => ({ finding, quote: 'a quote long enough', block: 0 });
const teaching = ['Pharmacy students were taught pharmacology with a simulation curriculum instead of lectures.', 'Mean test scores improved after the course.'];
const trial = ['Patients were randomly assigned to dapagliflozin 10 mg or placebo.', 'The hazard ratio for the primary outcome was 0.61.'];

test('a teaching method is never a drug', () => {
  const { analysis, removed } = enforceClinicalScope({ ...base, drugs: [drug('Interactive simulation curriculum', 'educational intervention'), drug('Online teaching module'), drug('Dapagliflozin', 'SGLT2 inhibitor')] }, trial);
  assert.deepEqual(analysis.drugs.map(d => d.name), ['Dapagliflozin']);
  assert.equal(removed, 2);
});
test('learning outcomes are never trial results or treatment efficacy', () => {
  const { analysis } = enforceClinicalScope({ ...base, triples: [triple('simulation-based teaching', 'improved', 'test scores'), triple('case-based learning', 'demonstrated', 'treatment efficacy'), triple('dapagliflozin', 'reduced', 'kidney failure')] }, trial);
  assert.deepEqual(analysis.triples.map(t => [t.subject, t.evidence_type]), [['simulation-based teaching', 'observation'], ['dapagliflozin', 'trial_result']]);
});
test('a teaching study is recognised, has no drugs and fails the training gate', () => {
  assert.equal(studyScope(teaching), 'educational');
  const guarded = applyScopeGuard({ analysis: { ...base, drugs: [drug('Lidocaine'), drug('Adrenaline')], findings: [finding('a'), finding('b'), finding('c')], triples: [triple('teaching module', 'improved', 'dose calculation')] }, model: 'x', generated_at: 'now', discarded: 0, passages: teaching, error: null });
  assert.equal(guarded.study_scope, 'educational');
  assert.deepEqual(guarded.analysis?.drugs, []);
  assert.equal(guarded.analysis && isTrainingSuitable(guarded.analysis), false);
  assert.equal(trainingGate(guarded)?.label, 'Excluded from training: Non-clinical');
});
test('a drug trial keeps its drug, its trial results and its training gate', () => {
  assert.equal(studyScope(trial), 'biomedical');
  const input = { ...base, drugs: [drug('Dapagliflozin')], findings: [finding('a'), finding('b')], triples: [triple('dapagliflozin', 'reduced', 'death from renal causes')] };
  const guarded = applyScopeGuard({ analysis: input, model: 'x', generated_at: 'now', discarded: 0, passages: trial, error: null });
  assert.deepEqual(guarded.analysis, input);
  assert.equal(guarded.scope_removed, 0);
  assert.equal(trainingGate(guarded)?.label, 'AI training suitable: Yes');
});
test('a clinical paper that mentions students or confidence intervals is not treated as teaching', () => {
  assert.equal(studyScope(['Students aged 18 to 25 received 500 mg amoxicillin or placebo in a double-blind trial at a university clinic.']), 'biomedical');
  assert.equal(studyScope(['Patients with heart failure were enrolled; the 95% confidence interval was 0.5 to 0.7.']), 'biomedical');
});
test('pasted PMIDs, DOIs and links are recognised; topics are not', () => {
  assert.deepEqual(parsePublicationReference('https://pubmed.ncbi.nlm.nih.gov/32970396/'), { kind: 'pmid', value: '32970396' });
  assert.deepEqual(parsePublicationReference('PMID: 17090235'), { kind: 'pmid', value: '17090235' });
  assert.deepEqual(parsePublicationReference('33567185'), { kind: 'pmid', value: '33567185' });
  assert.deepEqual(parsePublicationReference('https://pmc.ncbi.nlm.nih.gov/articles/PMC8921450/'), { kind: 'pmcid', value: 'PMC8921450' });
  assert.deepEqual(parsePublicationReference('https://doi.org/10.1056/NEJMoa2024816.'), { kind: 'doi', value: '10.1056/NEJMoa2024816' });
  assert.deepEqual(parsePublicationReference('doi:10.1056/NEJMoa2024816'), { kind: 'doi', value: '10.1056/NEJMoa2024816' });
  assert.equal(parsePublicationReference('malaria vaccine'), null);
  assert.equal(parsePublicationReference('COVID-19 2020'), null);
  assert.equal(referenceQuery({ kind: 'pmid', value: '32970396' }), 'EXT_ID:32970396 AND SRC:MED');
});
