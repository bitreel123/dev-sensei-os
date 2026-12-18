// Live benchmark: bun benchmarks/pilot-j01-j10/run.ts [J01 J02 ...]
// Fetches each abstract from PubMed, runs the unchanged engine on the Abstract only (no title or metadata),
// rewrites snapshot.json (without the abstract text) and exits non-zero if any record breaks the pilot rules.
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import { analyzePublication } from '../../src/lib/publication-analysis.server';
import type { AnalysisResult } from '../../src/lib/publication-analysis';
import { PILOT_CASES, pilotFailures } from './expected';

const file = process.env['PILOT_SNAPSHOT'] ?? new URL('./snapshot.json', import.meta.url).pathname;
const snapshot: Record<string, AnalysisResult> = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
const wanted = process.argv.slice(2);
const cases = PILOT_CASES.filter(c => !wanted.length || wanted.includes(c.label));
async function abstract(pmid: string): Promise<string> {
  const xml = await (await fetch(`https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pubmed&retmode=xml&id=${pmid}`)).text();
  return [...xml.matchAll(/<AbstractText([^>]*)>([\s\S]*?)<\/AbstractText>/g)].map(m => {
    const label = /Label="([^"]+)"/.exec(m[1] ?? '')?.[1];
    return `${label ? `${label}: ` : ''}${(m[2] ?? '').replace(/<[^>]+>/g, '').trim()}`;
  }).join('\n\n');
}
let failed = 0;
for (let i = 0; i < cases.length; i += 3) {
  await Promise.all(cases.slice(i, i + 3).map(async c => {
    const summary = await abstract(c.pmid);
    const now = new Date().toISOString();
    const result = await analyzePublication({ id: `research-MED-${c.pmid}`, kind: 'research', title: '', summary, source: 'PubMed', source_url: `https://pubmed.ncbi.nlm.nih.gov/${c.pmid}/`, published_at: null, authors: '', doi: null, fetched_at: now }, null);
    const problems = pilotFailures(c, result);
    if (problems.length) failed++;
    console.log(`${c.label} ${c.kind.padEnd(8)} ${problems.length ? `FAIL: ${problems.join('; ')}` : 'pass'} · drugs=[${result.analysis?.drugs.map(d => d.name).join(', ') ?? ''}] · gate=${result.analysis?.training_suitable} · scope=${result.study_scope}`);
    if (result.analysis) snapshot[c.label] = { ...result, passages: [] };
  }));
  writeFileSync(file, `${JSON.stringify(Object.fromEntries(Object.entries(snapshot).sort()), null, 1)}\n`);
}
console.log(failed ? `${failed} of ${cases.length} records failed` : `all ${cases.length} records passed`);
process.exit(failed ? 1 : 0);
