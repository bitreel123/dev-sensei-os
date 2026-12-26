import { useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useInfiniteQuery, useSuspenseQuery } from '@tanstack/react-query';
import { ArrowUpRight, ArrowRight, BookmarkCheck, BookmarkPlus, Database, FileText, Loader2, RefreshCw, X } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { splitByRecency } from '@/lib/search-terms';
import { useSavedSearches } from '@/hooks/use-saved-searches';
import { Button } from '@/components/ui/button';
import { explorerQuery } from '@/lib/health-evidence.queries';
import { findPublication, getExplorer } from '@/lib/health-evidence.functions';
import { parsePublicationReference } from '@/lib/publication-lookup';
import type { EvidenceEntry } from '@/lib/health-evidence';
import { EvidenceVisual, evidenceTopic } from './evidence-visual';
import { EvidenceFeatured } from './evidence-featured';
import { BingSearch } from './bing-search';
import { SearchDossier } from './search-dossier';
import searchWallpaper from '@/assets/question-silhouette-landscape.jpg.asset.json';

export function evidenceDate(value: string | null) {
  return value ? new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : 'Date not supplied';
}

export function EvidenceRow({ entry, index }: { entry: EvidenceEntry; index?: number }) {
  return <article className="je-post"><Link to="/evidence/$id" params={{ id: entry.id }} aria-label={`Read ${entry.title}`}>
    <EvidenceVisual entry={entry} index={index} showCredit={false} />
    <div className="je-post-body"><div className="je-result-meta"><span>{evidenceTopic(entry)}</span><time dateTime={entry.published_at ?? undefined}>{evidenceDate(entry.published_at)}</time>{entry.dataset === 'verified' && <span className="je-dataset-flag"><Database aria-hidden />Verified dataset</span>}</div><h3>{entry.title}</h3><p className="je-excerpt">{entry.summary || 'Publication information is available inside this report.'}</p><div className="je-post-foot"><span className="sr-only">Open report</span><ArrowUpRight /></div></div>
  </Link></article>;
}

export function SearchExplorer() {
  const { data: initial } = useSuspenseQuery(explorerQuery());
  const [input, setInput] = useState('');
  const [query, setQuery] = useState('');
  const [newsLimit, setNewsLimit] = useState(15);
  const [dataset, setDataset] = useState<'all' | 'verified'>('all');
  const results = useInfiniteQuery({
    queryKey: ['health-explorer-pages', query, dataset], initialPageParam: '*',
    queryFn: ({ pageParam }) => getExplorer({ data: { query, cursor: pageParam, dataset } }),
    getNextPageParam: last => last.research.nextCursor ?? undefined,
    ...(query === '' && dataset === 'all' ? { initialData: { pages: [initial], pageParams: ['*'] } } : {}),
    staleTime: 5 * 60 * 1000, refetchInterval: 5 * 60 * 1000, retry: 1,
  });
  const first = results.data?.pages[0];
  const news = first?.news ?? [];
  const research = [...new Map((results.data?.pages.flatMap(p => p.research.entries) ?? []).map(e => [e.id, e])).values()];
  const featured = [...initial.news, ...initial.research.entries].sort((a, b) => Number(b.content_access === 'complete') - Number(a.content_access === 'complete') || (b.published_at ?? '').localeCompare(a.published_at ?? '')).slice(0, 5);
  const navigate = useNavigate();
  const lookup = useServerFn(findPublication);
  const [finding, setFinding] = useState(false);
  const [lookupNotice, setLookupNotice] = useState('');
  // A pasted PMID, DOI or PubMed link opens that publication directly instead of running a topic search.
  const openReference = async (reference: string) => {
    setFinding(true); setLookupNotice('');
    try {
      const found = await lookup({ data: { reference } });
      if (found.id) await navigate({ to: '/evidence/$id', params: { id: found.id } });
      else setLookupNotice(found.unavailable ? 'The publication source could not be reached. Please try again.' : 'No publication was found for that PMID, DOI or link. Check it and try again.');
    } catch { setLookupNotice('The publication could not be opened. Please try again.'); }
    finally { setFinding(false); }
  };
  const submit = (v = input) => {
    if (parsePublicationReference(v)) { void openReference(v.trim()); return; }
    setLookupNotice(''); setQuery(v.trim()); setNewsLimit(15); if (v.trim() === query) void results.refetch();
  };
  const saved = useSavedSearches();
  const isSaved = saved.items.some(item => item.query.toLowerCase() === query.toLowerCase());
  const posts = [...news.slice(0, newsLimit), ...research];
  // Searches and the dataset view are grouped by age so new work is not buried under older papers.
  const grouped = query || dataset === 'verified' ? splitByRecency(posts, first?.checkedAt ?? '') : null;
  const widened = (first?.terms ?? []).filter(group => group.length > 1);
  return <div className="je-explorer je-editorial">
    <BingSearch value={input} onChange={v => { setInput(v); if (!v.trim() && query) { setQuery(''); setLookupNotice(''); setNewsLimit(15); } }} onSearch={submit} loading={results.isFetching || finding} image={searchWallpaper.url} placeholder="Search topics or paste a PMID / DOI" label="Search health topics, or paste a PMID, DOI or PubMed link" />
    {finding && <p role="status" className="je-status"><Loader2 className="animate-spin" /> Opening that publication…</p>}
    {lookupNotice && <p role="alert" className="je-status">{lookupNotice}</p>}
    {saved.items.length > 0 && <nav className="je-saved" aria-label="Saved searches"><strong>Saved searches</strong><ul>{saved.items.map(item => <li key={item.id}><Button variant="link" size="sm" onClick={() => { setInput(item.query); submit(item.query); }}>{item.query}</Button><Button variant="ghost" size="icon" className="size-6" disabled={saved.remove.isPending} aria-label={`Remove saved search ${item.query}`} title="Remove" onClick={() => saved.remove.mutate(item.id)}><X className="size-3" /></Button></li>)}</ul></nav>}
    {(saved.save.error || saved.remove.error) && <p role="alert" className="je-status">{saved.save.error?.message ?? saved.remove.error?.message}</p>}
    {!query && dataset === 'all' && <EvidenceFeatured entries={featured} />}
    {results.isPending && <p role="status" className="je-status"><Loader2 className="animate-spin" /> Searching…</p>}
    {results.isError && <p role="alert" className="je-status">Results could not be loaded. Try refreshing.</p>}
    {first && <>
      {(!first.research.available || !first.newsAvailable) && <p role="status" className="jd-preview-notice">Some results are temporarily unavailable.</p>}
      {query && dataset === 'all' && research.length > 0 && <SearchDossier key={query} query={query} entries={research} />}
      <div className="je-results je-results-full"><div className="bs-results-head"><span>{dataset === 'verified' ? (query ? `Verified datasets for “${query}”` : 'Publications with a verified dataset') : query ? `All results for “${query}”` : 'Latest reports'}</span><div className="flex flex-wrap items-center justify-end gap-1"><Select value={dataset} onValueChange={v => { setDataset(v === 'verified' ? 'verified' : 'all'); setNewsLimit(15); }}><SelectTrigger aria-label="Filter results by dataset" className="h-9 w-[13.5rem]"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All publications</SelectItem><SelectItem value="verified">Has verified dataset</SelectItem></SelectContent></Select>{query && !saved.loading && (saved.user ? <Button variant="outline" size="sm" disabled={isSaved || saved.save.isPending} onClick={() => saved.save.mutate(query)}>{isSaved ? <BookmarkCheck /> : <BookmarkPlus />}{isSaved ? 'Search saved' : 'Save this search'}</Button> : <Button asChild variant="outline" size="sm"><Link to="/login"><BookmarkPlus />Sign in to save this search</Link></Button>)}<Button variant="ghost" size="icon" onClick={() => void results.refetch()} disabled={results.isFetching} title="Refresh" aria-label="Refresh"><RefreshCw className={results.isFetching ? 'animate-spin' : ''} /></Button></div></div>
        {widened.length > 0 && <p className="je-terms">Also searched: {widened.map(group => group.join(', ')).join(' · ')}</p>}
        {dataset === 'verified' && <p className="je-terms">Publications already analysed whose quote-checked records passed the automated training gate. Not expert-reviewed; reuse rights are shown on each publication.</p>}
        {grouped ? <>
          {grouped.recent.length > 0 && <section aria-label="Recent publications"><h3 className="je-group-head">Recent · last 12 months</h3><div className="bs-grid">{grouped.recent.map((entry, i) => <EvidenceRow key={entry.id} entry={entry} index={i} />)}</div></section>}
          {grouped.older.length > 0 && <section aria-label="Older publications"><h3 className="je-group-head">Older</h3><div className="bs-grid">{grouped.older.map((entry, i) => <EvidenceRow key={entry.id} entry={entry} index={grouped.recent.length + i} />)}</div></section>}
        </> : <div className="bs-grid">{posts.map((entry, i) => <EvidenceRow key={entry.id} entry={entry} index={i} />)}</div>}
        {!posts.length && !results.isFetching && <p className="je-empty">{dataset === 'verified' ? 'No analysed publication with a verified dataset matches this search yet. Switch to All publications, open a paper and run its report to check it.' : 'No open publication matched. Try the condition name on its own, for example “stomach ulcer”.'}</p>}<div className="bs-more">{news.length > newsLimit && <Button variant="outline" onClick={() => setNewsLimit(n => n + 15)}>Show more <ArrowRight /></Button>}{results.hasNextPage && <Button variant="outline" onClick={() => void results.fetchNextPage()} disabled={results.isFetchingNextPage}>{results.isFetchingNextPage ? <Loader2 className="animate-spin" /> : <FileText />} Load more</Button>}</div>
      </div>
    </>}
  </div>;
}
