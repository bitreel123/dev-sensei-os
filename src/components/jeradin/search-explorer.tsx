import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useInfiniteQuery, useSuspenseQuery } from '@tanstack/react-query';
import { ArrowUpRight, ArrowRight, FileText, Loader2, RefreshCw, Search, Activity, Bug, Brain, Dna, Microscope, Globe2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { explorerQuery } from '@/lib/health-evidence.queries';
import { getExplorer } from '@/lib/health-evidence.functions';
import type { EvidenceEntry } from '@/lib/health-evidence';
import { DashboardAnatomy } from './dashboard-anatomy';
import { evidenceAnatomy } from '@/lib/evidence-intelligence';
import { EvidenceVisual, evidenceTopic } from './evidence-visual';
import { EvidenceFeatured } from './evidence-featured';
import { BingSearch } from './bing-search';
import searchWallpaper from '@/assets/question-silhouette-landscape.jpg.asset.json';

export function evidenceDate(value: string | null) {
  return value ? new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : 'Date not supplied';
}
const topics = [{ name: 'All topics', query: '', icon: Activity }, { name: 'Infectious disease', query: 'infection', icon: Bug }, { name: 'Oncology', query: 'cancer', icon: Microscope }, { name: 'Neuroscience', query: 'brain', icon: Brain }, { name: 'Genomics', query: 'genomics', icon: Dna }, { name: 'Public health', query: 'health', icon: Globe2 }];
function EvidenceRow({ entry }: { entry: EvidenceEntry }) {
  return <article className="je-post"><Link to="/evidence/$id" params={{ id: entry.id }}>
    <EvidenceVisual entry={entry} />
    <div className="je-post-body"><div className="je-result-meta"><span>{evidenceTopic(entry)}</span><time dateTime={entry.published_at ?? undefined}>{evidenceDate(entry.published_at)}</time></div><h3>{entry.title}</h3><p className="je-excerpt">{entry.summary || 'Publication information is available inside this report.'}</p><div className="je-post-foot"><small>{entry.source}</small><ArrowUpRight /></div></div>
  </Link></article>;
}
export function SearchExplorer() {
  const { data: initial } = useSuspenseQuery(explorerQuery());
  const [input, setInput] = useState('');
  const [query, setQuery] = useState('');
  const [topic, setTopic] = useState('All topics');
    const [newsLimit, setNewsLimit] = useState(12);
  const results = useInfiniteQuery({
    queryKey: ['health-explorer-pages', query], initialPageParam: '*',
    queryFn: ({ pageParam }) => getExplorer({ data: { query, cursor: pageParam } }),
    getNextPageParam: last => last.research.nextCursor ?? undefined,
    ...(query === '' ? { initialData: { pages: [initial], pageParams: ['*'] } } : {}),
    staleTime: 5 * 60 * 1000, refetchInterval: 5 * 60 * 1000, retry: 1,
  });
  const first = results.data?.pages[0];
  const news = first?.news ?? [];
  const research = [...new Map((results.data?.pages.flatMap(p => p.research.entries) ?? []).map(e => [e.id, e])).values()];
  const featured = [...initial.news, ...initial.research.entries].sort((a, b) => Number(b.content_access === 'complete') - Number(a.content_access === 'complete') || (b.published_at ?? '').localeCompare(a.published_at ?? '')).slice(0, 5);
  const submit = (v = input) => { setTopic('All topics'); setQuery(v.trim()); setNewsLimit(12); if (v.trim() === query) void results.refetch(); };
  const posts = [...news.slice(0, newsLimit), ...research];
  const anatomyEntry = research[0] ?? news[0];
  const anatomyStages = evidenceAnatomy(anatomyEntry?.mentions ?? []);
  return <div className="je-explorer je-editorial">
    <BingSearch value={input} onChange={setInput} onSearch={submit} loading={results.isFetching} image={searchWallpaper.url} />
    {!query && <EvidenceFeatured entries={featured} />}
    <div className="je-topics" aria-label="Health topics">{topics.map(t => <Button key={t.name} variant="ghost" aria-pressed={topic === t.name} className={topic === t.name ? 'is-selected' : ''} onClick={() => { setTopic(t.name); setQuery(t.query); setInput(t.query); setNewsLimit(12); }}><t.icon /><span>{t.name}</span></Button>)}</div>
    
    {results.isPending && <p role="status" className="je-status"><Loader2 className="animate-spin" /> Searching…</p>}
    {results.isError && <p role="alert" className="je-status">Results could not be loaded. Try refreshing.</p>}
    {first && <>
      
      {(!first.research.available || !first.newsAvailable) && <p role="status" className="jd-preview-notice">{!first.research.available ? 'Some results are temporarily unavailable.' : 'Some results are temporarily unavailable.'}</p>}
      <div className="je-layout"><div className="je-results"><div className="bs-results-head"><span>{query ? `Results for “${query}”` : 'Top stories'}</span><Button variant="ghost" size="icon" onClick={() => void results.refetch()} disabled={results.isFetching} title="Refresh" aria-label="Refresh"><RefreshCw className={results.isFetching ? 'animate-spin' : ''} /></Button></div>
        <div className="bs-grid">{posts.map(entry => <EvidenceRow key={entry.id} entry={entry} />)}</div>{!posts.length && <p className="je-empty">No results. Try a broader health topic.</p>}<div className="bs-more">{news.length > newsLimit && <Button variant="outline" onClick={() => setNewsLimit(n => n + 12)}>Show more <ArrowRight /></Button>}{results.hasNextPage && <Button variant="outline" onClick={() => void results.fetchNextPage()} disabled={results.isFetchingNextPage}>{results.isFetchingNextPage ? <Loader2 className="animate-spin" /> : <FileText />} Load more</Button>}</div>
      </div><aside className="je-context"><div className="jd-section-head"><h2>Human anatomy</h2><Activity size={16} /></div><DashboardAnatomy stages={anatomyStages} />{anatomyEntry && <p className="text-sm">Article mentions: {anatomyEntry.title}</p>}<p>Educational organ locations, not proven effects.</p></aside></div>
    </>}
  </div>;
}
