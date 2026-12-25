import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { applyScopeGuard, groundAnalysis, nullResultNote, overstatesNullResult, separateConclusions, type AnalysisResult, type PublicationAnalysis } from '../../lib/publication-analysis';

const base: PublicationAnalysis = { headline: 'x', findings: [], anatomy: [], pathogens: [], mechanism: [], cases: [], molecular: [], biotech: [], drugs: [], triples: [], overview: [], training_suitable: 'no', training_reason: '' };
const NULL_QUOTE = "There was no statistically significant difference in students' knowledge retention between high-fidelity simulation and case-based tutorial sessions.";
const AUTHOR_QUOTE = "High-fidelity simulation was found to be as effective as case-based tutorial sessions in terms of students' retention of knowledge.";

// Rule (blind pilot J03, PMID 39150900): "no significant difference" is the measured result; "equivalent" is not.
test('a no-significant-difference result is never recorded as equivalent', () => {
  const out = separateConclusions({ ...base,
    findings: [{ finding: 'Simulation and tutorials were equivalent for knowledge retention.', quote: NULL_QUOTE, block: 2 }],
    triples: [{ subject: 'high-fidelity simulation', relation: 'equivalent to', object: 'case-based tutorial sessions', evidence_type: 'observation', quote: NULL_QUOTE, block: 2 }],
  }, []);
  assert.equal(out.findings[0]?.finding, NULL_QUOTE);
  assert.equal(out.triples[0]?.relation, 'showed no statistically significant difference from');
  assert.equal(overstatesNullResult('showed no statistically significant difference from case-based tutorial sessions', NULL_QUOTE), false);
});
test("the authors' interpretation is kept in its own field, out of the measured results", () => {
  const out = separateConclusions({ ...base, findings: [
    { finding: 'No statistically significant difference in knowledge retention was detected.', quote: NULL_QUOTE, block: 2 },
    { finding: 'Simulation was demonstrated to be as effective as tutorials.', quote: AUTHOR_QUOTE, block: 3 },
  ] }, []);
  assert.deepEqual(out.findings.map(f => f.quote), [NULL_QUOTE]);
  assert.deepEqual(out.conclusions?.map(c => c.quote), [AUTHOR_QUOTE]);
});
test('a sentence from the Conclusions passage, or one that says "suggest", is a conclusion', () => {
  const passages = ['RESULTS: Mean score was 71% versus 64%.', 'CONCLUSIONS: Simulation teaching improves long-term retention.'];
  const out = separateConclusions({ ...base,
    findings: [{ finding: 'Mean score was 71% versus 64%.', quote: 'Mean score was 71% versus 64%.', block: 0 }, { finding: 'Simulation improves retention.', quote: 'Simulation teaching improves long-term retention.', block: 1 }],
    triples: [{ subject: 'simulation', relation: 'associated with', object: 'more effective learning', evidence_type: 'observation', quote: 'These data suggest that simulation is associated with more effective learning.', block: 0 }],
  }, passages);
  assert.equal(out.findings.length, 1);
  assert.equal(out.triples.length, 0);
  assert.equal(out.conclusions?.length, 2);
});
test('measured trial results with numbers stay measured results', () => {
  const input: PublicationAnalysis = { ...base,
    findings: [{ finding: 'The hazard ratio for the primary outcome was 0.61.', quote: 'The hazard ratio for the primary outcome was 0.61 (95% CI, 0.51 to 0.72).', block: 0 }, { finding: 'Adverse events were similar in the two groups.', quote: 'The incidence of adverse events was similar in the two groups.', block: 0 }],
    triples: [{ subject: 'dapagliflozin', relation: 'reduced', object: 'kidney failure', evidence_type: 'trial_result', quote: 'Dapagliflozin was noninferior to placebo (hazard ratio 0.93; 95% CI 0.84 to 1.03).', block: 0 }],
  };
  assert.deepEqual(separateConclusions(input, ['RESULTS: ...']), input);
});
test('conclusions need a verbatim quote like every other item', () => {
  const { analysis } = groundAnalysis({ ...base, conclusions: [{ conclusion: 'Authors recommend simulation.', quote: 'a sentence that is not in the paper at all', block: 0 }, { conclusion: 'Authors found them as effective.', quote: AUTHOR_QUOTE, block: 0 }] }, [AUTHOR_QUOTE]);
  assert.deepEqual(analysis.conclusions?.map(c => c.quote), [AUTHOR_QUOTE]);
});
test('recorded J03 keeps "as effective as" out of the measured results and flags the summary', () => {
  const snapshot = JSON.parse(readFileSync(new URL('../../../benchmarks/pilot-j01-j10/snapshot.json', import.meta.url), 'utf8')) as Record<string, AnalysisResult>;
  const j03 = snapshot['J03']; assert.ok(j03);
  const a = applyScopeGuard(j03).analysis; assert.ok(a);
  const measured = [...a.findings.map(f => f.finding), ...a.triples.map(t => `${t.relation} ${t.object}`)].join(' ');
  assert.doesNotMatch(measured, /equivalent|as effective as|comparable/i);
  assert.ok(a.findings.some(f => f.quote === NULL_QUOTE));
  assert.deepEqual(a.conclusions?.map(c => c.quote), [AUTHOR_QUOTE]);
  assert.match(nullResultNote(a) ?? '', /not proof that the options are equivalent/);
});
