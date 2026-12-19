import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { Bookmark, Download, Loader2, RefreshCw, Table2, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { useDatasetBasket } from '@/hooks/use-dataset-basket';
import { compareDatasetBasket, exportDatasetBasket } from '@/lib/dataset-basket.functions';
import { filterRecordTypes, RECORD_TYPES, serializeDatasetBundle, type ComparisonRow } from '@/lib/dataset-bundle';
import { downloadText } from '@/lib/evidence-download';

export function DatasetBasket() {
  const basket = useDatasetBasket();
  const run = useServerFn(exportDatasetBasket);
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [bundle, setBundle] = useState<Awaited<ReturnType<typeof exportDatasetBasket>> | null>(null);
  const compareFn = useServerFn(compareDatasetBasket);
  const [types, setTypes] = useState<string[]>(Object.keys(RECORD_TYPES));
  const [comparison, setComparison] = useState<ComparisonRow[] | null>(null);
  const ids = basket.papers.filter(p => selected.includes(p.evidence_id)).map(p => p.evidence_id);
  const toggle = (id: string) => { setSelected(current => current.includes(id) ? current.filter(v => v !== id) : [...current, id]); setBundle(null); setComparison(null); };
  const toggleType = (type: string) => { setTypes(current => current.includes(type) ? current.filter(v => v !== type) : [...current, type]); setBundle(null); };
  const compare = async () => {
    setBusy(true); setError(''); setComparison(null);
    try { setComparison((await compareFn({ data: { ids: ids.slice(0, 25) } })).rows); }
    catch { setError('The comparison could not be prepared. Please try again.'); }
    finally { setBusy(false); }
  };
  const exportSelection = async (format: 'jsonl' | 'csv') => {
    setBusy(true); setError(''); setBundle(null);
    try {
      const combined: Awaited<ReturnType<typeof exportDatasetBasket>> = { records: [], skipped: [], paperCount: 0 };
      for (let offset = 0; offset < ids.length; offset += 100) {
        const result = await run({ data: { ids: ids.slice(offset, offset + 100) } });
        combined.records.push(...filterRecordTypes(result.records, types)); combined.skipped.push(...result.skipped); combined.paperCount += result.paperCount;
      }
      setBundle(combined);
      if (combined.records.length) await downloadText(`jeradin-dataset-${new Date().toISOString().slice(0, 10)}.${format}`, serializeDatasetBundle(combined.records, format), format === 'csv' ? 'text/csv;charset=utf-8' : 'application/x-ndjson;charset=utf-8');
    } catch { setError('The export could not be completed. Your saved papers are safe; please try again.'); }
    finally { setBusy(false); }
  };
  return <section className="border-b border-border py-6" aria-label="Saved dataset basket">
    <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="flex items-center gap-2 text-xl font-semibold"><Bookmark />My dataset basket</h2>{basket.user && <span className="text-sm text-muted-foreground">{basket.papers.length} saved · {ids.length} selected</span>}</div>
    {basket.loading ? <p role="status" className="py-4">Loading your account…</p> : !basket.user ? <div className="py-4"><Button asChild variant="outline"><Link to="/login">Sign in to view saved papers</Link></Button></div> : basket.query.isPending ? <p role="status" className="py-4">Loading saved papers…</p> : basket.query.isError ? <div role="alert" className="py-4"><p>{basket.query.error.message}</p><Button variant="ghost" onClick={() => void basket.query.refetch()}><RefreshCw />Retry</Button></div> : !basket.papers.length ? <p className="py-4 text-sm text-muted-foreground">No papers saved yet.</p> : <>
      <div className="my-4 flex flex-wrap gap-2"><Button variant="ghost" size="sm" disabled={busy} onClick={() => { setSelected(ids.length === basket.papers.length ? [] : basket.papers.map(p => p.evidence_id)); setBundle(null); }}>{ids.length === basket.papers.length ? 'Clear selection' : 'Select all saved papers'}</Button><Button variant="outline" disabled={!ids.length || !types.length || busy} onClick={() => void exportSelection('jsonl')}><Download />Export basket JSONL</Button><Button variant="outline" disabled={!ids.length || !types.length || busy} onClick={() => void exportSelection('csv')}><Download />Export basket CSV</Button><Button variant="outline" disabled={ids.length < 2 || busy} onClick={() => void compare()}><Table2 />Compare selected papers</Button></div>
      <fieldset className="mb-4 border border-border p-3"><legend className="px-1 text-sm font-semibold">Choose what goes into the export</legend><div className="grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2 lg:grid-cols-5">{Object.entries(RECORD_TYPES).map(([type, label]) => <label key={type} className="flex items-center gap-2 text-sm"><Checkbox checked={types.includes(type)} disabled={busy} onCheckedChange={() => toggleType(type)} />{label}</label>)}</div>{!types.length && <p role="alert" className="mt-2 text-sm">Choose at least one record type to export.</p>}</fieldset>
      <ul className="divide-y divide-border">{basket.papers.map(paper => <li key={paper.evidence_id} className="flex items-start gap-3 py-4"><Checkbox className="mt-1 shrink-0" aria-label={`Include ${paper.title}`} checked={ids.includes(paper.evidence_id)} disabled={busy} onCheckedChange={() => toggle(paper.evidence_id)} /><div className="min-w-0 flex-1"><Link to="/evidence/$id" params={{ id: paper.evidence_id }} className="break-words font-medium hover:underline">{paper.title}</Link><p className="mt-1 break-words text-xs text-muted-foreground">{paper.source}{paper.doi ? ` · DOI: ${paper.doi}` : ''}</p></div><Button variant="ghost" size="icon" disabled={busy || basket.remove.isPending} aria-label={`Remove ${paper.title}`} title="Remove from basket" onClick={() => { basket.remove.mutate(paper.evidence_id); setBundle(null); }}><Trash2 className="size-4" /></Button></li>)}</ul>
      <p className="mt-4 text-sm text-muted-foreground">Exports contain eligible structured records, supporting quotes, source passages and reuse terms. Automated checks are not expert review; commercial training rights remain unassessed.</p>
    </>}
    {comparison && <section className="mt-4" aria-label="Paper comparison"><h3 className="mb-2 text-lg font-semibold">Side-by-side comparison</h3><div className="pub-table"><table><thead><tr><th>Paper</th><th>Training gate</th><th>Drugs & interventions</th><th>Pathogens</th><th>Body structures</th><th>Findings</th><th>Main finding</th></tr></thead><tbody>{comparison.map(row => <tr key={row.id}><td className="min-w-48"><Link to="/evidence/$id" params={{ id: row.id }} className="font-medium underline">{row.title}</Link></td><td>{row.gate}</td><td>{row.interventions.join(', ') || '—'}</td><td>{row.pathogens.join(', ') || '—'}</td><td>{row.structures.join(', ') || '—'}</td><td>{row.analysed ? row.findings : '—'}</td><td className="min-w-64">{row.analysed ? row.topFinding || '—' : 'Open the paper once to complete its analysis.'}</td></tr>)}</tbody></table></div><p className="mt-2 text-sm text-muted-foreground">Built from each paper’s saved analysis. Papers studied different groups in different ways, so this table is for orientation, not a ranking of treatments.</p></section>}
    {busy && <p role="status" className="mt-4 flex items-center gap-2"><Loader2 className="animate-spin" />Checking saved evidence…</p>}
    {(error || basket.remove.error) && <p role="alert" className="mt-4">{error || basket.remove.error?.message}</p>}
    {bundle && <div className="mt-4" role="status"><p>{bundle.records.length ? `${bundle.records.length} records exported from ${bundle.paperCount} papers.` : 'No eligible records to export.'}</p>{bundle.skipped.length > 0 && <details className="mt-2"><summary>{bundle.skipped.length} papers excluded from this export</summary><ul className="mt-2 space-y-2">{bundle.skipped.map(p => <li key={p.id} className="text-sm"><Link to="/evidence/$id" params={{ id: p.id }} className="font-medium underline">{p.title}</Link><p className="text-muted-foreground">{p.reason}</p></li>)}</ul></details>}{bundle.records[0] && <details className="mt-3"><summary>Preview exported record</summary><pre className="mt-2 max-h-96 overflow-auto border border-border bg-muted p-3 text-xs">{JSON.stringify(bundle.records[0], null, 2)}</pre></details>}</div>}
  </section>;
}