import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { applyScopeGuard, type AnalysisResult } from '../../lib/publication-analysis';
import { PILOT_CASES, pilotFailures } from '../../../benchmarks/pilot-j01-j10/expected';

// Recorded engine output for the ten blind-pilot abstracts (refresh with: bun benchmarks/pilot-j01-j10/run.ts).
const snapshot = JSON.parse(readFileSync(new URL('../../../benchmarks/pilot-j01-j10/snapshot.json', import.meta.url), 'utf8')) as Record<string, AnalysisResult>;
for (const c of PILOT_CASES) test(`${c.label} (PMID ${c.pmid}) stays a ${c.kind} record`, () => {
  const recorded = snapshot[c.label];
  assert.ok(recorded, `${c.label} is missing from the recorded benchmark`);
  assert.deepEqual(pilotFailures(c, recorded), []);
  // The guard must leave an already-clean record unchanged.
  assert.deepEqual(applyScopeGuard(recorded).analysis, recorded.analysis);
});
test('a teaching record that regresses is caught', () => {
  const j02 = snapshot['J02']; const c = PILOT_CASES[1];
  assert.ok(j02?.analysis && c);
  const broken: AnalysisResult = { ...j02, analysis: { ...j02.analysis, training_suitable: 'yes', drugs: [{ name: 'Online teaching module', drug_class: 'Not stated', mechanism: 'Not stated', stage: 'Not stated', outcome: 'improved efficacy', comparator: 'Not stated', adverse_effects: 'Not stated', quote: 'the teaching module significantly improved', block: 0 }] } };
  assert.ok(pilotFailures(c, broken).length > 0);
  assert.deepEqual(pilotFailures(c, applyScopeGuard(broken)), []);
});
