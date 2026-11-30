import { useMemo, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useQueries } from '@tanstack/react-query';
import { ArrowUpRight } from 'lucide-react';
import { explorerQuery } from '@/lib/health-evidence.queries';
import { evidenceAnatomy, type EvidenceMention } from '@/lib/evidence-intelligence';
import { DashboardAnatomy } from './dashboard-anatomy';
import { EvidenceRow } from './search-explorer';
import pathogenWallpaper from '@/assets/pathogen-world-map.jpeg.asset.json';
import { BingSearch } from './bing-search';
import { EvidenceFeatured } from './evidence-featured';
import { pathogenQueriesForDate } from './pathogen-queries';

// Several disease searches keep the default mapping varied instead of malaria-only.
export function PathogenExplorer() {
  const [input, setInput] = useState('');
  const [term, setTerm] = useState('');
  const dailyTerms = useMemo(() => pathogenQueriesForDate(new Date()), []);
  const terms = term ? [term] : dailyTerms;
  const results = useQueries({ queries: terms.map(query => ({ ...explorerQuery(query), refetchInterval: false })) });
  const items = useMemo(() => {
    const entries = results.flatMap(result => result.data ? [...result.data.research.entries, ...result.data.news] : []);
    return [...new Map(entries.map(entry => [entry.id, entry])).values()].slice(0, 20);
  }, [results]);
  const isFetching = results.some(result => result.isFetching);
  const failed = results.some(result => result.isError);
  const mentions = useMemo(() => items.flatMap(entry => entry.mentions ?? []), [items]);
  const groups = useMemo(() => {
    const grouped = new Map<string, Map<string, number>>();
    for (const mention of mentions) {
      const group = grouped.get(mention.category) ?? new Map<string, number>();
      group.set(mention.name, (group.get(mention.name) ?? 0) + 1);
      grouped.set(mention.category, group);
    }
    return [...grouped.entries()].map(([category, names]) => ({ category, names: [...names.entries()].sort((a, b) => b[1] - a[1]) }));
  }, [mentions]);
  const stages = useMemo(() => evidenceAnatomy(dedupe(mentions)), [mentions]);
  const search = (value: string) => {
    const next = value.trim();
    if (!next) return;
    setInput(next);
    if (next === term) results.forEach(result => { void result.refetch(); });
    else setTerm(next);
  };
  const heading = term ? `Pathogen report: ${term}` : 'Pathogen reports across diseases';
  return <section aria-label="Pathogen research">
    <BingSearch value={input} onChange={setInput} onSearch={search} loading={isFetching} placeholder="Search any disease, virus or infection" label="Search pathogens" image={pathogenWallpaper.url} />
    {items.length > 0 && <EvidenceFeatured entries={items.slice(0, 5)} />}
    <div className="jd-section-head"><h2>{heading}</h2><small>{items.length} complete reports</small></div>
    <article className="jd-report jd-path-report">
      <div className="jd-report-body">
        <h3>Structured findings across reports</h3>
        {isFetching && !items.length ? <p role="status">Building report…</p> : groups.length ? <dl className="jd-facts">{groups.map(group => <div key={group.category}><dt>{group.category}</dt><dd>{group.names.slice(0, 6).map(([name, count]) => `${name} (${count})`).join(', ')}</dd></div>)}</dl> : <p>No structured mentions found yet.</p>}
        <p className="text-sm">Counts are automated mentions in these reports, not expert-reviewed findings. Not medical advice.</p>
      </div>
      <div className="jd-report-anatomy"><DashboardAnatomy stages={stages} /></div>
      <aside className="jd-path-posts" aria-label="Reports beside the virtual human"><h3>Posts to read</h3>{items.slice(0, 4).map(entry => <Link key={entry.id} to="/evidence/$id" params={{ id: entry.id }}><span>{entry.title}</span><ArrowUpRight /></Link>)}</aside>
    </article>
    <div className="jd-section-head"><h2>{term ? `Reports on ${term}` : 'Latest disease, virus and infection reports'}</h2></div>
    {failed && !items.length ? <p role="alert">Sources could not be reached. Try again.</p> : isFetching && !items.length ? <p role="status">Searching…</p> : items.length ? <div className="bs-grid">{items.map((entry, index) => <EvidenceRow key={entry.id} entry={entry} index={index} />)}</div> : <p role="status">No results found. Try another disease or pathogen.</p>}
    {failed && items.length > 0 && <p role="status" className="jd-preview-notice">Some disease searches are temporarily unavailable; the remaining reports are shown.</p>}
  </section>;
}

function dedupe(list: EvidenceMention[]) {
  const seen = new Set<string>();
  return list.filter(mention => {
    const key = `${mention.category}:${mention.name}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
