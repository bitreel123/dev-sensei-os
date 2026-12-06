import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { buildDatasetBundle, serializeDatasetBundle, type BundlePaper } from '../../lib/dataset-bundle';
import { ENGINE_NAME, type PublicationAnalysis } from '../../lib/publication-analysis';

const analysis: PublicationAnalysis = { headline: '', findings: [1, 2, 3].map(n => ({ finding: `Finding ${n}`, quote: `Treatment reduced symptoms in group ${n}.`, block: n - 1 })), anatomy: [], pathogens: [], mechanism: [], cases: [], molecular: [], biotech: [], drugs: [], triples: [], overview: [], training_suitable: 'yes', training_reason: '' };
function paper(id = 'research-MED-123'): BundlePaper {
  return { entry: { id, title: 'Study', kind: 'research', summary: '', authors: 'Authors', source: 'Journal', source_url: 'https://europepmc.org/article/MED/123', doi: '10.123/study', fetched_at: '2026-12-06', published_at: '2026-12-06' }, content: { blocks: [], complete: true, license: 'CC BY 4.0', licenseUrl: 'https://creativecommons.org/licenses/by/4.0/', credit: 'Journal', mediaNotice: null, parserVersion: 2 }, result: { analysis, passages: analysis.findings.map(f => f.quote), model: 'private-provider-name', generated_at: '2026-12-06', error: null, discarded: 0 } };
}
test('combined JSONL and CSV include records from each publication with DOI, quotes, passages and rights', () => {
  const bundle = buildDatasetBundle([paper(), paper('research-MED-456')]);
  assert.equal(bundle.paperCount, 2); assert.equal(bundle.records.length, 6);
  const jsonl = serializeDatasetBundle(bundle.records, 'jsonl');
  assert.equal(jsonl.split('\n').length, 6);
  const row = JSON.parse(jsonl.split('\n')[0] ?? '{}');
  assert.equal(row.provenance.doi, '10.123/study'); assert.equal(row.quote, 'Treatment reduced symptoms in group 1.'); assert.equal(row.evidence_passage, row.quote);
  assert.equal(row.provenance.training_rights, 'unassessed');
  const csv = serializeDatasetBundle(bundle.records, 'csv'); assert.ok(csv.includes('provenance')); assert.ok(csv.includes('10.123/study')); assert.equal(csv.split('\r\n').length, 7);
});
test('duplicate papers and duplicate records are exported once', () => {
  const p = paper(); if (p.result) p.result.analysis = { ...analysis, findings: [...analysis.findings, ...analysis.findings] };
  assert.equal(buildDatasetBundle([p, p]).records.length, 3);
});
test('unsuitable publications produce no training records', () => {
  const p = paper(); if (p.result) p.result.analysis = { ...analysis, training_suitable: 'no' };
  assert.equal(buildDatasetBundle([p]).records.length, 0);
});
test('restricted or incomplete manuscripts cannot be exported as training records', () => {
  const p = paper(); if (p.content) p.content.license = 'CC BY-NC 4.0';
  assert.equal(buildDatasetBundle([p]).records.length, 0);
  if (p.content) { p.content.license = 'CC BY 4.0'; p.content.complete = false; }
  assert.equal(buildDatasetBundle([p]).records.length, 0);
});
test('quotes missing literally from their passage are dropped', () => {
  const p = paper(); if (p.result) p.result.passages = ['Invented finding', 'treatment reduced symptoms in group 2.', 'Treatment reduced symptoms in group 3.'];
  assert.equal(buildDatasetBundle([p]).records.length, 1);
});
test('missing cached analysis is skipped rather than fabricated', () => {
  const p = paper(); p.result = null;
  const bundle = buildDatasetBundle([p]); assert.equal(bundle.records.length, 0); assert.equal(bundle.skipped.length, 1);
});
test('provider names never appear in exports', () => {
  const text = serializeDatasetBundle(buildDatasetBundle([paper()]).records, 'jsonl');
  assert.ok(text.includes(ENGINE_NAME)); assert.ok(!text.includes('private-provider-name'));
});
test('CSV neutralizes spreadsheet formulas and preserves quotes', () => {
  const p = paper(); p.entry.title = ' =IMPORTXML("bad")';
  const csv = serializeDatasetBundle(buildDatasetBundle([p]).records, 'csv');
  assert.ok(csv.includes('""')); assert.ok(!csv.includes('," =IMPORTXML'));
});