import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Download, Loader2, RefreshCw, FileText, Printer, ShieldCheck, CheckCircle2, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Link } from '@tanstack/react-router';
import { getPublicationAnalysis, getSavedPublicationAnalysis } from '@/lib/publication-analysis.functions';
import { useAuth } from '@/hooks/use-auth';
import { getCaseNews } from '@/lib/case-news.functions';
import { caseNewsTerms } from '@/lib/case-news';
import { useState } from 'react';
import { isTrainingSuitable, nullResultNote, type AnalysisResult } from '@/lib/publication-analysis';
import { validateTrainingRecords, type ValidationReport } from '@/lib/training-validation';
import type { EvidenceEntry } from '@/lib/health-evidence';
import { OrganIllustration, PathogenIllustration } from './publication-illustrations';
import { MoleculeViewer } from './molecule-viewer';
import { BODY_REGIONS, bodyRegion } from '@/lib/body-regions';

export const SIGN_IN_TO_ANALYSE = 'This publication has not been read yet. Sign in and Jeradin reads it for you.';
// Visitors see analyses that are already saved; only signed-in readers start a new one.
export function usePublicationAnalysis(id: string, enabled: boolean) {
  const run = useServerFn(getPublicationAnalysis);
  const saved = useServerFn(getSavedPublicationAnalysis);
  const auth = useAuth();
  const signedIn = Boolean(auth.user);
  return useQuery<AnalysisResult>({
    queryKey: signedIn ? ['publication-analysis', id] : ['publication-analysis', id, 'visitor'],
    queryFn: async () => signedIn ? run({ data: { id } }) : (await saved({ data: { id } })) ?? { analysis: null, model: null, generated_at: new Date().toISOString(), discarded: 0, passages: [], error: SIGN_IN_TO_ANALYSE },
    enabled: enabled && !auth.loading, staleTime: Infinity, gcTime: Infinity, retry: false,
  });
}
const stated = (v: string | undefined) => v && !/^not stated$/i.test(v.trim()) ? v : null;
function Cite({ block, quote }: { block: number; quote: string }) {
  return <blockquote className="pub-cite"><p>“{quote}”</p><a href={`#article-section-src-${block}`}>Source: passage {block + 1}</a></blockquote>;
}
function Field({ label, value }: { label: string; value: string | undefined }) {
  const v = stated(value); return v ? <div><dt>{label}</dt><dd>{v}</dd></div> : null;
}
function Empty({ children }: { children: string }) { return <p className="pub-empty">{children}</p>; }

export function AnalysisGate({ query, children }: { query: ReturnType<typeof usePublicationAnalysis>; children: (r: AnalysisResult & { analysis: NonNullable<AnalysisResult['analysis']> }) => React.ReactNode }) {
  if (query.isPending) return <p role="status" className="je-loading"><Loader2 className="animate-spin" />Reading the publication and building the structured report…</p>;
  const r = query.data;
  if (r?.error === SIGN_IN_TO_ANALYSE) return <div className="je-availability"><strong>{r.error}</strong><Button asChild variant="outline" size="sm"><Link to="/login">Sign in</Link></Button></div>;
  if (!r?.analysis) return <div className="je-availability"><strong>{r?.error ?? 'The analysis could not be generated right now.'}</strong><Button variant="ghost" size="sm" onClick={() => void query.refetch()} disabled={query.isFetching}><RefreshCw />Try again</Button></div>;
  return <>{children({ ...r, analysis: r.analysis })}</>;
}

export function BodyAnatomyPanel({ r }: { r: AnalysisResult & { analysis: NonNullable<AnalysisResult['analysis']> } }) {
  const a = r.analysis;
  const grouped = BODY_REGIONS.map(([id, label]) => ({ id, label, items: a.anatomy.filter(s => bodyRegion(s.structure, s.system) === id) })).filter(g => g.items.length);
  const on = (id: string) => grouped.some(g => g.id === id) ? 'is-on' : '';
  return <>
    {grouped.length > 0 && <><h3 className="pub-h">Body regions in this publication</h3><div className="pub-regions" data-testid="body-regions"><svg viewBox="0 0 100 150" role="img" aria-label={`Body outline highlighting: ${grouped.map(g => g.label).join(', ')}`}><g className={on('limbs')}><rect x="17" y="32" width="10" height="50" rx="5" /><rect x="73" y="32" width="10" height="50" rx="5" /><rect x="34" y="92" width="13" height="54" rx="6" /><rect x="53" y="92" width="13" height="54" rx="6" /></g><g className={on('head')}><circle cx="50" cy="13" r="10" /><rect x="45" y="22" width="10" height="7" /></g><rect className={on('chest')} x="30" y="29" width="40" height="24" rx="7" /><rect className={on('abdomen')} x="32" y="54" width="36" height="20" rx="3" /><rect className={on('pelvis')} x="32" y="75" width="36" height="16" rx="6" /></svg><ul>{grouped.map(g => <li key={g.id}><strong>{g.label}</strong><span>{[...new Set(g.items.map(s => s.structure))].join(', ')}</span></li>)}</ul></div></>}
    <h3 className="pub-h">Structures named in this publication</h3>
    {a.anatomy.length ? <div className="pub-grid">{grouped.flatMap(g => g.items).map((s, i) => <article key={i} className="pub-card"><OrganIllustration name={`${s.structure} ${s.system}`} /><div><small>{[BODY_REGIONS.find(([id]) => id === bodyRegion(s.structure, s.system))?.[1], s.level, s.system].filter(stated).join(' · ')}</small><h4>{s.structure}</h4><dl className="pub-dl"><Field label="Role here" value={s.role} /><Field label="Stated effect" value={s.effect} /></dl><Cite block={s.block} quote={s.quote} /></div></article>)}</div> : <Empty>The publication does not name specific body structures.</Empty>}
    <h3 className="pub-h">Pathogens</h3>
    {a.pathogens.length ? <div className="pub-grid">{a.pathogens.map((p, i) => <article key={i} className="pub-card"><PathogenIllustration kind={p.kind} name={p.name} /><div><small>{p.kind}</small><h4>{p.name}</h4><dl className="pub-dl"><Field label="Structure" value={p.morphology} /><Field label="Entry route" value={p.entry_route} /><Field label="Target / receptor" value={p.target} /></dl><Cite block={p.block} quote={p.quote} /></div></article>)}</div> : <Empty>No pathogen is described in this publication.</Empty>}
    <h3 className="pub-h">How it develops</h3>
    {a.mechanism.length ? <ol className="pub-steps">{a.mechanism.map((s, i) => <li key={i}><span>{i + 1}</span><div><h4>{s.step}</h4><p>{s.description}</p><Cite block={s.block} quote={s.quote} /></div></li>)}</ol> : <Empty>The publication does not describe a step-by-step mechanism.</Empty>}
    <p className="jd-a-note">Illustrations are educational. Every label above is taken from the publication text; body regions are grouped automatically from those names.</p>
  </>;
}
export function CasesPanel({ r, title = '' }: { r: AnalysisResult & { analysis: NonNullable<AnalysisResult['analysis']> }; title?: string }) {
  const groups = [['current', 'Current cases'], ['previous', 'Previous cases']] as const;
  const cases = r.analysis.cases;
  const terms = caseNewsTerms(r.analysis.pathogens.map(p => p.name), title);
  return <>
    {cases.length ? groups.map(([key, label]) => { const list = cases.filter(c => (c.period === key) || (key === 'previous' && c.period !== 'current')); return list.length ? <section key={key}><h3 className="pub-h">{label}</h3><ol className="pub-timeline">{list.map((c, i) => <li key={i}><time>{stated(c.year) ?? 'Year not stated'}</time><div><h4>{stated(c.location) ?? 'Location not stated'}{stated(c.count) ? ` · ${c.count}` : ''}</h4><p>{c.what_happened}</p>{stated(c.response) && <p><strong>Response / solution:</strong> {c.response}</p>}<Cite block={c.block} quote={c.quote} /></div></li>)}</ol></section> : null; }) : <Empty>This publication does not report specific cases, outbreaks or incidents.</Empty>}
    <CaseNews terms={terms} />
  </>;
}

function CaseNews({ terms }: { terms: string[] }) {
  const run = useServerFn(getCaseNews);
  const q = useQuery({ queryKey: ['case-news', terms], queryFn: () => run({ data: { terms } }), enabled: terms.length > 0, staleTime: 30 * 60_000, retry: false });
  return <section aria-label="Outbreak news reports">
    <h3 className="pub-h">Outbreak news reports</h3>
    {!terms.length ? <Empty>No disease or pathogen in this publication to match with outbreak reports.</Empty>
      : q.isPending ? <p role="status" className="je-loading"><Loader2 className="animate-spin" />Finding official outbreak reports…</p>
      : !q.data?.length ? <Empty>No official outbreak reports matched this publication.</Empty>
      : <ol className="pub-timeline">{q.data.map(n => <li key={n.url}><time>{n.date ? new Date(n.date).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : 'Date not stated'}</time><div><h4>{n.title}</h4>{n.summary && <p>{n.summary.length > 900 ? `${n.summary.slice(0, 900)}…` : n.summary}</p>}{n.response && <p><strong>Response / solution:</strong> {n.response.length > 600 ? `${n.response.slice(0, 600)}…` : n.response}</p>}<a href={n.url} target="_blank" rel="noreferrer">Read the full report · {n.source}</a></div></li>)}</ol>}
  </section>;
}
export function MolecularPanel({ r }: { r: AnalysisResult & { analysis: NonNullable<AnalysisResult['analysis']> } }) {
  const m = r.analysis.molecular;
  return m.length ? <div className="pub-table"><table><thead><tr><th>Type</th><th>Marker / assay</th><th>Value</th><th>Context</th><th>Source</th></tr></thead><tbody>{m.map((x, i) => <tr key={i}><td>{x.category}</td><td>{x.name}</td><td>{stated(x.value) ?? '—'}</td><td>{x.context}</td><td><a href={`#article-section-src-${x.block}`} title={x.quote}>Passage {x.block + 1}</a></td></tr>)}</tbody></table></div> : <Empty>No laboratory measurements, genes or biomarkers are reported in this publication.</Empty>;
}
export function BiotechPanel({ r }: { r: AnalysisResult & { analysis: NonNullable<AnalysisResult['analysis']> } }) {
  const b = r.analysis.biotech;
  return b.length ? <div className="pub-grid">{b.map((x, i) => <article key={i} className="pub-card pub-card-plain"><div><h4>{x.technology}</h4><p>{x.application}</p><Cite block={x.block} quote={x.quote} /></div></article>)}</div> : <Empty>No biotechnology platforms or methods are described in this publication.</Empty>;
}
export function DrugsPanel({ r }: { r: AnalysisResult & { analysis: NonNullable<AnalysisResult['analysis']> } }) {
  const d = r.analysis.drugs;
  if (!d.length) return <Empty>No drugs, vaccines or interventions are evaluated in this publication.</Empty>;
  return <><h3 className="pub-h">Comparison</h3><div className="pub-table"><table><thead><tr><th>Intervention</th><th>Class</th><th>Mechanism</th><th>Stage</th><th>Outcome</th><th>Compared with</th><th>Adverse effects</th></tr></thead><tbody>{d.map((x, i) => <tr key={i}><td><strong>{x.name}</strong></td><td>{stated(x.drug_class) ?? '—'}</td><td>{stated(x.mechanism) ?? '—'}</td><td>{stated(x.stage) ?? '—'}</td><td>{stated(x.outcome) ?? '—'}</td><td>{stated(x.comparator) ?? '—'}</td><td>{stated(x.adverse_effects) ?? '—'}</td></tr>)}</tbody></table></div>
    <h3 className="pub-h">Evidence for each intervention</h3>{d.map((x, i) => <div key={i} className="pub-evidence"><h4>{x.name}</h4><Cite block={x.block} quote={x.quote} />{d.findIndex(y => y.name.toLowerCase() === x.name.toLowerCase()) === i && <MoleculeViewer name={x.name} />}</div>)}<p className="jd-a-note">Only results reported in this publication are shown. Not medical advice.</p></>;
}

function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type })); const a = document.createElement('a'); a.href = url; a.download = name; a.click(); URL.revokeObjectURL(url);
}
const csvCell = (v: string) => `"${(/^[=+\-@]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;
export function TrainingPanel({ r, entry }: { r: AnalysisResult & { analysis: NonNullable<AnalysisResult['analysis']> }; entry: EvidenceEntry }) {
  const a = r.analysis;
  const provenance = { publication_id: entry.id, title: entry.title, doi: entry.doi, source: entry.source, source_url: entry.source_url, extracted_by: r.model, extracted_at: r.generated_at, review_status: 'unreviewed' };
  const records = [
    ...a.triples.map(t => ({ task: 'relation_extraction', ...t })),
    ...a.findings.map(f => ({ task: 'grounded_qa', question: `What does "${entry.title}" find?`, answer: f.finding, quote: f.quote, block: f.block })),
    ...a.anatomy.map(s => ({ task: 'entity_anatomy', entity: s.structure, system: s.system, level: s.level, effect: s.effect, quote: s.quote, block: s.block })),
    ...a.pathogens.map(p => ({ task: 'entity_pathogen', entity: p.name, kind: p.kind, entry_route: p.entry_route, target: p.target, quote: p.quote, block: p.block })),
    ...a.drugs.map(d => ({ task: 'entity_intervention', entity: d.name, outcome: d.outcome, comparator: d.comparator, quote: d.quote, block: d.block })),
  ].map(rec => ({ ...rec, evidence_passage: r.passages[rec.block] ?? '', provenance }));
  const slug = entry.id.replace(/[^a-zA-Z0-9-]/g, '_');
  const [report, setReport] = useState<ValidationReport | null>(null);
  if (!isTrainingSuitable(a)) return <div className="je-availability"><strong>No training data for this publication.</strong><p>{a.training_reason || 'It does not contain enough concrete, verifiable facts to produce reliable records for training AI models.'}</p></div>;
  const tasks = Object.entries(records.reduce<Record<string, number>>((m, x) => ({ ...m, [x.task]: (m[x.task] ?? 0) + 1 }), {}));
  const types = Object.entries(a.triples.reduce<Record<string, number>>((m, x) => ({ ...m, [x.evidence_type]: (m[x.evidence_type] ?? 0) + 1 }), {}));
  const Bars = ({ title, rows }: { title: string; rows: [string, number][] }) => { const max = Math.max(1, ...rows.map(r => r[1])); return <figure className="pub-bars"><figcaption>{title}</figcaption>{rows.map(([k, v]) => <div key={k}><span>{k.replace(/_/g, ' ')}</span><i style={{ width: `${(v / max) * 100}%` }} /><b>{v}</b></div>)}</figure>; };
  return <>
    <p className="pub-lead">Structured, grounded records for training and evaluating biomedical models. Each record links its claim to the exact sentence and passage it came from, with full source details.</p>
    <dl className="pub-stats"><div><dt>Records</dt><dd>{records.length}</dd></div><div><dt>Relation triples</dt><dd>{a.triples.length}</dd></div><div><dt>Entities</dt><dd>{a.anatomy.length + a.pathogens.length + a.drugs.length}</dd></div><div><dt>Rejected (not found in text)</dt><dd>{r.discarded}</dd></div></dl>
    <div className="pub-bars-row"><Bars title="Records by task" rows={tasks} />{types.length > 0 && <Bars title="Triples by evidence type" rows={types} />}</div>
    <div className="flex flex-wrap gap-2"><Button onClick={() => setReport(validateTrainingRecords(records))}><ShieldCheck />Run data test</Button><Button variant="outline" disabled={!records.length} onClick={() => download(`${slug}.jsonl`, records.map(x => JSON.stringify(x)).join('\n'), 'application/jsonl')}><Download />JSONL training set</Button><Button variant="outline" disabled={!a.triples.length} onClick={() => download(`${slug}-triples.csv`, ['subject,relation,object,evidence_type,quote,passage', ...a.triples.map(t => [t.subject, t.relation, t.object, t.evidence_type, t.quote, String(t.block + 1)].map(csvCell).join(','))].join('\n'), 'text/csv')}><Download />Triples CSV</Button></div>
    {report && <section className="pub-test" role="status" aria-label="Data test results"><h3 className="pub-h">Data test: {report.passed} of {report.total} records passed</h3><ul>{report.checks.map(c => <li key={c.label}>{c.passed === report.total ? <CheckCircle2 /> : <XCircle />}{c.label}<b>{c.passed}/{report.total}</b></li>)}</ul>{report.failures.length > 0 && <ol>{report.failures.slice(0, 20).map(f => <li key={f.index}>Record {f.index + 1}: {f.reason}</li>)}</ol>}</section>}
    <h3 className="pub-h">Knowledge triples</h3>
    {a.triples.length ? <div className="pub-table"><table><thead><tr><th>Subject</th><th>Relation</th><th>Object</th><th>Evidence type</th><th>Source</th></tr></thead><tbody>{a.triples.map((t, i) => <tr key={i}><td>{t.subject}</td><td>{t.relation}</td><td>{t.object}</td><td>{t.evidence_type}</td><td><a href={`#article-section-src-${t.block}`} title={t.quote}>Passage {t.block + 1}</a></td></tr>)}</tbody></table></div> : <Empty>No relations could be grounded in the text.</Empty>}
    <h3 className="pub-h">Sample record</h3>{records[0] ? <pre className="pub-pre">{JSON.stringify(records[0], null, 2)}</pre> : <Empty>No records.</Empty>}
  </>;
}
function NullResultNote({ a }: { a: NonNullable<AnalysisResult['analysis']> }) {
  const note = nullResultNote(a);
  return note ? <div className="je-availability" role="note"><p>{note}</p></div> : null;
}
export function OverviewReport({ r }: { r: AnalysisResult & { analysis: NonNullable<AnalysisResult['analysis']> } }) {
  const o = r.analysis.overview;
  if (!o.length) return null;
  return <section className="pub-overview"><p className="pub-lead">{r.analysis.headline}</p><NullResultNote a={r.analysis} />{o.map((s, i) => <div key={i}><h3 className="pub-h">{s.heading}</h3><p>{s.text}</p><Cite block={s.block} quote={s.quote} /></div>)}</section>;
}
const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] ?? c));
export function DossierPanel({ r, entry }: { r: AnalysisResult & { analysis: NonNullable<AnalysisResult['analysis']> }; entry: EvidenceEntry }) {
  const a = r.analysis;
  const print = () => {
    const sec = (title: string, rows: string[]) => rows.length ? `<h2>${title}</h2><ul>${rows.join('')}</ul>` : '';
    const li = (main: string, quote: string, block: number) => `<li>${esc(main)}<br><small>“${esc(quote)}” — passage ${block + 1}</small></li>`;
    const html = `<!doctype html><html><head><title>${esc(entry.title)} — Jeradin dossier</title><style>body{font:14px/1.6 Georgia,serif;max-width:760px;margin:40px auto;color:#111}h1{font-size:24px}h2{font-size:17px;border-bottom:1px solid #ccc;margin-top:28px}small{color:#555}li{margin:8px 0}</style></head><body><p><small>Jeradin publication dossier</small></p><h1>${esc(entry.title)}</h1><p>${esc(a.headline)}</p>${sec('Measured results', a.findings.map(f => li(f.finding, f.quote, f.block)))}${sec('Authors\u2019 conclusions (their interpretation, not a measured result)', (a.conclusions ?? []).map(c => li(c.conclusion, c.quote, c.block)))}${sec('Body anatomy', a.anatomy.map(s => li(`${s.structure} (${s.system}): ${s.effect}`, s.quote, s.block)))}${sec('Pathogens', a.pathogens.map(p => li(`${p.name} — ${p.kind}`, p.quote, p.block)))}${sec('Mechanism', a.mechanism.map(s => li(`${s.step}: ${s.description}`, s.quote, s.block)))}${sec('Cases', a.cases.map(c => li(`${c.year} · ${c.location} · ${c.count}: ${c.what_happened}`, c.quote, c.block)))}${sec('Molecular data', a.molecular.map(m => li(`${m.name}: ${m.value} (${m.context})`, m.quote, m.block)))}${sec('Drugs and interventions', a.drugs.map(d => li(`${d.name}: ${d.outcome}`, d.quote, d.block)))}<h2>Publication details</h2><p>${esc(entry.authors || entry.source)}<br>${esc(entry.source)} · ${esc(entry.published_at ?? '')}<br>${entry.doi ? `DOI: ${esc(entry.doi)}<br>` : ''}${esc(entry.source_url)}</p><p><small>Structured by ${esc(r.model ?? '')} on ${esc(r.generated_at)}. Every item quotes the publication; not medical advice.</small></p></body></html>`;
    const w = window.open('', '_blank'); if (!w) return; w.document.write(html); w.document.close(); w.focus(); w.print();
  };
  return <><p className="pub-lead">A clean, printable report of everything structured from this publication, with every claim quoted and the full source listed.</p><div className="flex flex-wrap gap-2"><Button onClick={print}><Printer />Download PDF report</Button><Button variant="outline" onClick={() => download(`${entry.id}-dossier.json`, JSON.stringify({ publication: { title: entry.title, authors: entry.authors, source: entry.source, source_url: entry.source_url, doi: entry.doi, published_at: entry.published_at }, ...a, model: r.model, generated_at: r.generated_at }, null, 2), 'application/json')}><FileText />Download full JSON</Button></div><h3 className="pub-h">Summary</h3><p>{a.headline}</p><NullResultNote a={a} /><h3 className="pub-h">Measured results</h3><p className="jd-a-note">What the quoted results themselves establish.</p>{a.findings.length ? <ul className="pub-findings">{a.findings.map((f, i) => <li key={i}><p>{f.finding}</p><Cite block={f.block} quote={f.quote} /></li>)}</ul> : <Empty>No findings could be grounded in the text.</Empty>}{(a.conclusions?.length ?? 0) > 0 && <><h3 className="pub-h">Authors’ conclusions</h3><p className="jd-a-note">The authors’ own interpretation, kept separate from the measured results above and left out of training exports.</p><ul className="pub-findings">{a.conclusions?.map((c, i) => <li key={i}><p>{c.conclusion}</p><Cite block={c.block} quote={c.quote} /></li>)}</ul></>}</>;
}
export function AnalysisSources({ r }: { r: AnalysisResult | undefined }) {
  if (!r?.analysis) return null;
  const a = r.analysis;
  const used = [...new Set([...a.findings, ...a.anatomy, ...a.pathogens, ...a.mechanism, ...a.cases, ...a.molecular, ...a.biotech, ...a.drugs, ...a.triples].map(x => x.block))].sort((x, y) => x - y);
  return <section><h3 className="pub-h">Sources behind the structured report</h3><dl className="jd-facts"><div><dt>Structured by</dt><dd>{r.model}</dd></div><div><dt>Generated</dt><dd>{new Date(r.generated_at).toLocaleString('en-GB')}</dd></div><div><dt>Grounding</dt><dd>Every item is matched to a verbatim quote; {r.discarded} unsupported items were rejected</dd></div><div><dt>Review status</dt><dd>Automated · not expert-reviewed</dd></div></dl>
    <ol className="pub-sources">{used.map(b => <li key={b} id={`article-section-src-${b}`}><strong>Passage {b + 1}</strong><p>{r.passages[b]}</p></li>)}</ol></section>;
}
