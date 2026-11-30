import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { validateTrainingRecords } from '../../lib/training-validation';
import { isTrainingSuitable, type PublicationAnalysis } from '../../lib/publication-analysis';

const passage = 'Remdesivir reduced the median time to recovery from 15 days to 10 days.';
const good = { task: 'grounded_qa', answer: 'Faster recovery', quote: 'reduced the median time to recovery', block: 0, evidence_passage: passage };

test('a grounded, complete record passes every check', () => {
  const r = validateTrainingRecords([good]);
  assert.equal(r.passed, 1);
});
test('a quote missing from its passage fails', () => {
  const r = validateTrainingRecords([{ ...good, quote: 'cured every patient within two days' }]);
  assert.equal(r.passed, 0);
  assert.match(r.failures[0]!.reason, /Quote not found/);
});
test('duplicates and empty fields fail', () => {
  const r = validateTrainingRecords([good, good, { ...good, answer: ' ' }]);
  assert.equal(r.passed, 1);
});
test('publications marked unsuitable produce no training data', () => {
  const base = { triples: [{}, {}, {}], findings: [] } as unknown as PublicationAnalysis;
  assert.equal(isTrainingSuitable({ ...base, training_suitable: 'no' }), false);
  assert.equal(isTrainingSuitable({ ...base, training_suitable: 'yes' }), true);
  assert.equal(isTrainingSuitable({ ...base, triples: [], training_suitable: 'yes' } as PublicationAnalysis), false);
});
