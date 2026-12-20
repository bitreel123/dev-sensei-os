import { useEffect, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { BookmarkCheck, BookmarkPlus, CircleCheck, Download, Loader2, TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useDatasetBasket } from '@/hooks/use-dataset-basket';
import { getSearchDossier } from '@/lib/search-dossier.functions';
import { getPublicationAnalysis } from '@/lib/publication-analysis.functions';
import { DOSSIER_SIZE, dossierFlags, dossierRow, dossierSummary, type DossierRow } from '@/lib/search-dossier';
import { ENGINE_NAME } from '@/lib/publication-analysis';
import { csvCell } from '@/lib/dataset-bundle';
import { downloadText } from '@/lib/evidence-download';
import type { EvidenceEntry } from '@/lib/health-evidence';

const refs = (numbers: number[]) => numbers.map(n => `[${n}]`).join('');
const list = (items: string[]) => items.length > 1 ? `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}` : items[0] ?? '';
const firstAuthor = (authors: string) => { const names = authors.split(',').map(n => n.trim()).filter(Boolean); return names.length > 1 ? `${names[0]} et al.` : names[0] ?? ''; };
const year = (entry: EvidenceEntry) => entry.published_at?.slice(0, 4) ?? 'n.d.';
const comparators = (row: DossierRow) => [...new Set(row.drugs.map(d => d.comparator).filter(Boolean))].join('; ');
function Source({ quote }: { quote: string }) {
  return <details className="sd-source"><summary>Source sentence</summary><q>{quote}</q></details>;
}

export function SearchDossier({ query, entries }: { query: string; entries: EvidenceEntry[] }) {
  const basket = useDatasetBasket();
  const client = useQueryClient();
  const load = useServerFn(getSearchDossier);
  const analyse = useServerFn(getPublicationAnalysis);
  const papers = entries.slice(0, DOSSIER_SIZE);
  const key = papers.map(p => p.id).join('|');
  const stored = useQuery({ queryKey: ['search-dossier', key], enabled: papers.length > 0, staleTime: 5 * 60 * 1000, retry: 1, queryFn: () => load({ data: { papers: papers.map(p => ({ id: p.id, title: p.title.slice(0, 600) })) } }) });
  const [fresh, setFresh] = useState<Record<string, DossierRow>>({});
  const [reading, setReading] = useState(false);
  const [saving, setSaving] = useState(false);
  const userId = basket.user?.id;
  // Signed-in readers get the unread papers analysed automatically, two at a time; each result is saved once for everyone.
  useEffect(() => {
    if (!stored.data || !userId) return;
    const queue = stored.data.rows.filter(row => !row.analysed).map(row => ({ id: row.id, title: papers.find(p => p.id === row.id)?.title ?? '' }));
    if (!queue.length) return;
    let active = true;
    setReading(true);
    const worker = async () => {
      for (let next = queue.shift(); next && active; next = queue.shift()) {
        const { id, title } = next;
        let row: DossierRow;
        try { row = dossierRow(id, title, await client.fetchQuery({ queryKey: ['publication-analysis', id], queryFn: () => analyse({ data: { id } }), staleTime: Infinity })); }
        catch { row = dossierRow(id, title, null); }
        if (!row.analysed && !row.error) row = { ...row, error: 'This publication could not be read right now.' };
        if (active) setFresh(current => ({ ...current, [id]: row }));
      }
    };
    void Promise.all([worker(), worker()]).finally(() => { if (active) setReading(false); });
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stored.data, userId]);

  if (!papers.length) return null;
  if (stored.isPending) return <p role="status" className="je-status"><span className="inline-flex items-center gap-2 font-normal"><Loader2 className="size-4 animate-spin" /> Building the evidence review…</span></p>;
  if (stored.isError || !stored.data) return <p role="alert" className="je-status">The evidence review could not be built. The publications are listed below.</p>;

  const rows = stored.data.rows.map(row => fresh[row.id] ?? row);
  const items = papers.flatMap((entry, i) => { const row = rows.find(r => r.id === entry.id); return row ? [{ entry, row, n: i + 1, flags: dossierFlags(row) }] : []; });
  const summary = dossierSummary(items.map(i => i.row));
  const unread = items.filter(i => !i.row.analysed && !i.row.error).length;
  const read = items.filter(i => i.row.analysed);
  const topic = query.charAt(0).toUpperCase() + query.slice(1);
  const savedIds = new Set(basket.papers.map(p => p.evidence_id));
  const allSaved = papers.every(p => savedIds.has(p.id));
  const saveAll = async () => {
    setSaving(true);
    try { for (const paper of papers) if (!savedIds.has(paper.id)) await basket.save.mutateAsync(paper); } catch { /* the basket hook reports the failure */ }
    finally { setSaving(false); }
  };
  const download = () => {
    const header = ['Ref', 'Title', 'Authors', 'Year', 'DOI', 'Study type (detected)', 'Study type source sentence', 'Group studied', 'Group source sentence', 'Treatments', 'Compared with', 'Main finding', 'Main finding source sentence', 'Cautions', 'Training gate', 'Link'];
    const lines = items.map(({ entry, row, n, flags }) => [n, entry.title, entry.authors, year(entry), entry.doi ?? '', row.design?.label ?? '', row.design?.quote ?? '', row.sample?.label ?? '', row.sample?.quote ?? '', row.drugs.map(d => d.name).join('; '), row.drugs.map(d => d.comparator).filter(Boolean).join('; '), row.findings[0]?.text ?? '', row.findings[0]?.quote ?? '', flags.join('; '), row.gate, entry.source_url]);
    void downloadText(`jeradin-evidence-review-${new Date().toISOString().slice(0, 10)}.csv`, [header, ...lines].map(line => line.map(csvCell).join(',')).join('\r\n'), 'text/csv;charset=utf-8');
  };

  return <article className="sd-paper" data-testid="search-dossier" aria-labelledby="sd-title">
    <header className="sd-head">
      <small>Jeradin evidence review · compiled automatically</small>
      <h2 id="sd-title">{topic}: what {papers.length} open-access publication{papers.length === 1 ? '' : 's'} report{papers.length === 1 ? 's' : ''}</h2>
      <p className="sd-byline">{ENGINE_NAME} · {new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })} · {summary.analysed} of {papers.length} publications read</p>
      <ul className="sd-badges" aria-label="Automatic checks">
        <li><CircleCheck />{summary.quotes} statements matched to a source sentence</li>
        <li><CircleCheck />Open access, reuse terms checked</li>
        <li><TriangleAlert />Automated, not expert-reviewed</li>
      </ul>
    </header>
    {reading && <p role="status" className="sd-progress"><Loader2 className="animate-spin" />Reading {unread} more publication{unread === 1 ? '' : 's'}. The review fills in as each one finishes.</p>}
    {!reading && unread > 0 && !basket.loading && !basket.user && <p className="sd-progress">{unread} of these publications {unread === 1 ? 'has' : 'have'} not been read yet. <Link to="/login" className="underline">Sign in</Link> and Jeradin reads them for you automatically.</p>}

    <section><h3>Abstract</h3>
      {summary.analysed === 0 ? <p>None of the {papers.length} best-matching publications has been read yet, so there is nothing to report so far.</p> : <p>
        This review covers the {papers.length} open-access publications that best match “{query}”; {summary.analysed} {summary.analysed === 1 ? 'has' : 'have'} been read so far.{' '}
        By study type: {list(summary.designs.map(d => `${d.label === 'Study type not detected' ? 'not detected' : d.label.toLowerCase()} ${refs(d.refs)}`))}.{' '}
        {summary.treatments.length > 0 && <>Treatments named: {list(summary.treatments.slice(0, 6).map(t => `${t.name} ${refs(t.refs)}`))}. </>}
        {summary.pathogens.length > 0 && <>Pathogens named: {list(summary.pathogens.slice(0, 6).map(p => `${p.name} ${refs(p.refs)}`))}. </>}
        {summary.quotes} statements were kept because each matches a sentence in its publication{summary.dropped > 0 && <>; {summary.dropped} {summary.dropped === 1 ? 'was' : 'were'} removed because no matching sentence was found</>}.{' '}
        The publications studied different groups in different ways, so this is a map of what was reported, not a ranking of treatments.
      </p>}
    </section>

    <section><h3>1. Evidence table</h3>
      <div className="sd-table"><table>
        <thead><tr><th>#</th><th>Publication</th><th>Study type</th><th>Group studied</th><th>Treatment</th><th>Compared with</th><th>Main finding</th><th>Cautions</th></tr></thead>
        <tbody>{items.map(({ entry, row, n, flags }) => <tr key={entry.id}>
          <td className="sd-num">{n}</td>
          <td className="sd-pub"><Link to="/evidence/$id" params={{ id: entry.id }}>{entry.title}</Link><span>{[firstAuthor(entry.authors), year(entry)].filter(Boolean).join(' · ')}</span></td>
          {row.analysed ? <>
            <td data-label="Study type" className={row.design ? undefined : 'sd-none'}>{row.design ? <>{row.design.label}<Source quote={row.design.quote} /></> : '—'}</td>
            <td data-label="Group studied" className={row.sample ? undefined : 'sd-none'}>{row.sample ? <>{row.sample.label}<Source quote={row.sample.quote} /></> : '—'}</td>
            <td data-label="Treatment" className={row.drugs.length ? undefined : 'sd-none'}>{row.drugs.length ? row.drugs.map(d => <div key={d.name}>{d.name}{d.stage && <span> ({d.stage})</span>}<Source quote={d.quote} /></div>) : '—'}</td>
            <td data-label="Compared with" className={comparators(row) ? undefined : 'sd-none'}>{comparators(row) || '—'}</td>
            <td data-label="Main finding" className={row.findings[0] ? 'sd-finding' : 'sd-none'}>{row.findings[0] ? <>{row.findings[0].text}<Source quote={row.findings[0].quote} /></> : '—'}</td>
            <td data-label="Cautions">{flags.length ? <ul className="sd-flags">{flags.map(flag => <li key={flag}>{flag}</li>)}</ul> : 'None raised'}</td>
          </> : <td colSpan={6} className="sd-unread">{row.error || (reading ? 'Reading this publication…' : 'Not read yet.')}</td>}
        </tr>)}</tbody>
      </table></div>
      <p className="sd-note">Study type and group size are detected from the publication’s own wording; open “Source sentence” to see where each came from.</p>
    </section>

    {read.length > 0 && <section><h3>2. What each publication reports</h3>
      {read.map(({ entry, row, n }) => <div key={entry.id} className="sd-entry">
        <h4><span>[{n}]</span> <Link to="/evidence/$id" params={{ id: entry.id }}>{entry.title}</Link></h4>
        {row.headline && <p>{row.headline}</p>}
        {row.findings.length > 0 && <ul>{row.findings.map((f, i) => <li key={i}>{f.text} <q>{f.quote}</q></li>)}</ul>}
      </div>)}
    </section>}

    {read.some(i => i.row.drugs.length > 0) && <section><h3>3. Treatments across publications</h3>
      <ul className="sd-treatments">{read.flatMap(({ row, n }) => row.drugs.map(d => <li key={`${n}-${d.name}`}><strong>{d.name}</strong> [{n}]{d.outcome && <>: {d.outcome.replace(/[.\s]+$/, '')}.</>}{d.comparator && <> Compared with {d.comparator.replace(/[.\s]+$/, '')}.</>} <q>{d.quote}</q></li>))}</ul>
    </section>}

    <section className="sd-limits"><h3>Before you rely on this review</h3>
      <p>Jeradin checks that every statement above appears in its publication. It does not judge whether the science is sound. These still need a qualified reader:</p>
      <ul>
        <li>Whether the result matters for patients, not only for a laboratory measure.</li>
        <li>Whether the study was designed and analysed well enough to trust.</li>
        <li>Whether the dose, group and setting apply to your question.</li>
        <li>Whether later publications have corrected or retracted the work.</li>
      </ul>
      <p>This is research information, not medical advice.</p>
    </section>

    <section><h3>References</h3>
      <ol className="sd-refs">{items.map(({ entry, n }) => <li key={entry.id} value={n}>{entry.authors ? `${firstAuthor(entry.authors)} ` : ''}({year(entry)}). <Link to="/evidence/$id" params={{ id: entry.id }}>{entry.title}</Link>. {entry.source}.{entry.doi && <> <a href={`https://doi.org/${entry.doi}`} target="_blank" rel="noreferrer">doi:{entry.doi}</a></>}</li>)}</ol>
    </section>

    <footer className="sd-actions">
      <Button variant="outline" size="sm" onClick={download} disabled={summary.analysed === 0}><Download />Download table (CSV)</Button>
      {!basket.loading && (basket.user
        ? allSaved ? <Button asChild variant="outline" size="sm"><Link to="/datasets"><BookmarkCheck />Saved. Open my datasets</Link></Button>
          : <Button variant="outline" size="sm" onClick={() => void saveAll()} disabled={saving}>{saving ? <Loader2 className="animate-spin" /> : <BookmarkPlus />}Save these {papers.length} publications to my datasets</Button>
        : <Button asChild variant="outline" size="sm"><Link to="/login"><BookmarkPlus />Sign in to save these as a dataset</Link></Button>)}
      {basket.save.error && <p role="alert">{basket.save.error.message}</p>}
    </footer>
  </article>;
}
