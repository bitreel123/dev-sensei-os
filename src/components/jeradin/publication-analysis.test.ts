import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { groundAnalysis, type PublicationAnalysis } from '../../lib/publication-analysis';

const base: PublicationAnalysis = { headline: 'x', findings: [], anatomy: [], pathogens: [], mechanism: [], cases: [], molecular: [], biotech: [], drugs: [], triples: [], overview: [], training_suitable: 'yes', training_reason: '' };
const passages = ['Influenza infected the alveolar epithelium in 12 patients.', 'Oseltamivir shortened illness by two days.'];
test('keeps items quoted from the publication and fixes a wrong passage number', () => {
  const { analysis } = groundAnalysis({ ...base, drugs: [{ name: 'Oseltamivir', drug_class: 'Not stated', mechanism: 'Not stated', stage: 'Not stated', outcome: 'shortened illness', comparator: 'Not stated', adverse_effects: 'Not stated', quote: 'Oseltamivir shortened illness', block: 0 }] }, passages);
  assert.equal(analysis.drugs.length, 1);
  assert.equal(analysis.drugs[0]?.block, 1);
});
test('discards invented items whose quote is not in the publication', () => {
  const { analysis, discarded } = groundAnalysis({ ...base, findings: [{ finding: 'Cure found', quote: 'the drug cured all patients completely', block: 0 }] }, passages);
  assert.equal(analysis.findings.length, 0);
  assert.equal(discarded, 1);
});
