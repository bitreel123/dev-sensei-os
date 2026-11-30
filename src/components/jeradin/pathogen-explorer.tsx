import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Loader2, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { explorerQuery } from "@/lib/health-evidence.queries";
import { evidenceAnatomy, type EvidenceMention } from "@/lib/evidence-intelligence";
import { DashboardAnatomy } from "./dashboard-anatomy";
import { evidenceDate } from "./search-explorer";
import { BingSearch } from "./bing-search";
import { EvidenceFeatured } from "./evidence-featured";

const pathogens = ["Malaria", "Tuberculosis", "Influenza", "Cholera", "Dengue", "Mpox", "Antimicrobial resistance"];

// Live pathogen view: results, mention counts and anatomy all come from the retrieved reports.
export function PathogenExplorer() {
  const [input, setInput] = useState("");
  const [term, setTerm] = useState("Malaria");
  const { data, isFetching, isError, refetch } = useQuery({ ...explorerQuery(term), refetchInterval: false });
  const items = data ? [...data.research.entries, ...data.news].slice(0, 12) : [];
  const mentions = useMemo(() => items.flatMap(e => e.mentions ?? []), [items]);
  const groups = useMemo(() => {
    const m = new Map<string, Map<string, number>>();
    for (const x of mentions) {
      const g = m.get(x.category) ?? new Map<string, number>();
      g.set(x.name, (g.get(x.name) ?? 0) + 1);
      m.set(x.category, g);
    }
    return [...m.entries()].map(([category, names]) => ({ category, names: [...names.entries()].sort((a, b) => b[1] - a[1]) }));
  }, [mentions]);
  const stages = useMemo(() => evidenceAnatomy(dedupe(mentions)), [mentions]);
  const search = (value: string) => { const v = value.trim(); if (!v) return; setInput(v); if (v === term) void refetch(); else setTerm(v); };
  return <section aria-label="Pathogen research">
    <BingSearch value={input} onChange={setInput} onSearch={search} loading={isFetching} placeholder="Search a pathogen, e.g. cholera" label="Search pathogens" />
    <div className="jd-chips" style={{ marginTop: 10 }}>{pathogens.map(p => <button key={p} type="button" onClick={() => search(p)} aria-pressed={term === p} style={term === p ? { background: "var(--foreground)", color: "var(--background)" } : undefined}>{p}</button>)}</div>
    {items.length > 0 && <div style={{ marginTop: 14 }}><EvidenceFeatured entries={items.slice(0, 5)} /></div>}
    <div className="jd-section-head" style={{ marginTop: 16 }}><h2>Pathogen report: {term}</h2><small>{items.length} complete reports</small></div>
    <article className="jd-report jd-path-report">
      <div className="jd-report-body">
        <h4>Structured findings across reports</h4>
        {isFetching && !items.length ? <p role="status">Building report…</p> : groups.length ? <dl className="jd-facts">{groups.map(g => <div key={g.category}><dt>{g.category}</dt><dd>{g.names.slice(0, 6).map(([n, c]) => `${n} (${c})`).join(", ")}</dd></div>)}</dl> : <p>No structured mentions found yet for {term}.</p>}
        <p className="text-sm">Counts are automated mentions in the reports below, not expert-reviewed findings. Not medical advice.</p>
      </div>
      <div className="jd-report-anatomy"><DashboardAnatomy stages={stages} /></div>
    </article>
    <div className="jd-section-head" style={{ marginTop: 16 }}><h2>Reports on {term}</h2></div>
    {isError ? <p role="alert">Sources could not be reached. Try again.</p> : isFetching && !items.length ? <p role="status">Searching…</p> : items.length ? <div className="bs-grid">{items.map(e => <Link key={e.id} to="/evidence/$id" params={{ id: e.id }} className="bs-card"><small>{e.source} · {evidenceDate(e.published_at)}</small><h3 style={{ fontWeight: 700 }}>{e.title}</h3><p>{e.summary.slice(0, 200)}{e.summary.length > 200 ? "…" : ""}</p></Link>)}</div> : <p role="status">No results found for {term}.</p>}
  </section>;
}

function dedupe(list: EvidenceMention[]) {
  const seen = new Set<string>();
  return list.filter(m => { const k = `${m.category}:${m.name}`; if (seen.has(k)) return false; seen.add(k); return true; });
}
