// Checks exported training records: valid JSON, required fields present, quote found in its evidence passage, no duplicates.
export type TrainingRecord = { task: string; quote: string; block: number; evidence_passage: string; [k: string]: unknown };
export type ValidationReport = { total: number; passed: number; checks: { label: string; passed: number }[]; failures: { index: number; reason: string }[] };
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
export function validateTrainingRecords(records: TrainingRecord[]): ValidationReport {
  const seen = new Set<string>();
  const counts = { json: 0, fields: 0, grounded: 0, unique: 0 };
  const failures: ValidationReport['failures'] = [];
  records.forEach((rec, index) => {
    const reasons: string[] = [];
    let line = '';
    try { line = JSON.stringify(rec); JSON.parse(line); counts.json++; } catch { reasons.push('Not valid JSON'); }
    const empty = Object.entries(rec).filter(([k, v]) => k !== 'provenance' && typeof v === 'string' && !v.trim()).map(([k]) => k);
    if (!rec.task || empty.length) reasons.push(`Empty field: ${empty.join(', ') || 'task'}`); else counts.fields++;
    const q = norm(rec.quote ?? '');
    if (q.length >= 12 && norm(rec.evidence_passage ?? '').includes(q)) counts.grounded++; else reasons.push('Quote not found in its source passage');
    const { provenance: _p, ...core } = rec; const key = JSON.stringify(core);
    if (seen.has(key)) reasons.push('Duplicate record'); else { seen.add(key); counts.unique++; }
    if (reasons.length) failures.push({ index, reason: reasons.join('; ') });
  });
  return { total: records.length, passed: records.length - failures.length, failures, checks: [
    { label: 'Valid JSON lines', passed: counts.json }, { label: 'All fields filled', passed: counts.fields },
    { label: 'Quote matches source passage', passed: counts.grounded }, { label: 'No duplicates', passed: counts.unique },
  ] };
}
