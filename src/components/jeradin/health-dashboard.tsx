import { Suspense, useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Bug, ChevronDown, Database, Dna, Droplet, FileText, Microscope, PanelLeftClose, PanelLeftOpen, Radio, Search, Send, Bot, UserRound, X } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { LogoMark } from "./logo";
import { useAuth } from "@/hooks/use-auth";
import { useUserData } from "@/hooks/use-user-data";
import { DashboardAnatomy } from "./dashboard-anatomy";
import { pathogenTour } from "./dashboard-tour-data";
import { ReadFullReportLink } from "./report-article-page";
import { SearchExplorer } from "./search-explorer";
import { PathogenExplorer } from "./pathogen-explorer";

type View = "search" | "pathogen" | "datasets" | "assistant";
const pathogenUpdates = [
  { category: "Malaria", title: "Malaria research: tracing the parasite from entry to blood stage", summary: "An educational brief connecting mosquito transmission, the liver stage, blood-cell infection and immune response.", age: "Brief 01" },
  { category: "Virology", title: "Respiratory viruses: transmission and tissue response", summary: "A pathogen brief covering entry through the airways and the local immune response. Findings depend on the specific virus.", age: "Brief 02" },
  { category: "Microbiology", title: "Antimicrobial resistance: mechanisms under investigation", summary: "A reading brief on how microbes evade treatments and how resistance is studied across populations.", age: "Brief 03" },
];
const nav = [{ id: "search" as View, label: "Search Explorer", icon: Search, to: "/app" as const }, { id: "pathogen" as View, label: "Pathogen Mapping", icon: Bug, to: "/pathogen" as const }, { id: "datasets" as View, label: "Datasets", icon: Database, to: "/datasets" as const }, { id: "assistant" as View, label: "AI Assistant", icon: Bot, to: "/assistant" as const }];


export function HealthDashboard({ view = "search", children }: { view?: View; children?: ReactNode }) {
  const { user } = useAuth();
  const { credits } = useUserData(user?.id ?? null);
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [ask, setAsk] = useState("");
  const name = typeof user?.user_metadata?.full_name === "string" ? user.user_metadata.full_name : "Your account";
  const updates = pathogenUpdates;
  useEffect(() => {
    if (!mobileNav) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const close = (event: KeyboardEvent) => { if (event.key === "Escape") setMobileNav(false); };
    const resize = () => { if (window.innerWidth >= 1024) setMobileNav(false); };
    window.addEventListener("keydown", close);
    window.addEventListener("resize", resize);
    return () => { document.body.style.overflow = previous; window.removeEventListener("keydown", close); window.removeEventListener("resize", resize); };
  }, [mobileNav]);
  const toggle = () => { if (window.innerWidth < 1024) setMobileNav(s => !s); else setCollapsed(c => !c); };
  const openAssistant = () => { if (!ask.trim()) return; void navigate({ to: user ? "/chat" : "/login", search: user ? { view: "assistant", q: ask.trim() } : {} }); };
  return <div className={`jd-dash ${collapsed ? "is-collapsed" : ""}`}>
    {mobileNav && <div className="jd-backdrop" onClick={() => setMobileNav(false)} />}
    <aside id="dashboard-sidebar" className={`jd-side ${mobileNav ? "is-open" : ""}`}>
      <div className="jd-side-heading"><Link to="/" className="jd-brand"><LogoMark className="h-9 w-9 shrink-0 object-contain" /><span className="jd-copy"><strong>Jeradin</strong><small>Health Intelligence</small></span></Link><Button className="jd-mobile-close" variant="ghost" size="icon" onClick={() => setMobileNav(false)} aria-label="Close menu"><X /></Button></div>
      <nav aria-label="Dashboard pages">{nav.map(n => <Button asChild variant="ghost" key={n.id} className={view === n.id ? "is-active" : ""}><Link to={n.to} title={n.label} aria-current={view === n.id ? "page" : undefined} onClick={() => setMobileNav(false)}><n.icon /><span className="jd-copy">{n.label}</span></Link></Button>)}
        </nav>
      <Link to={user ? "/account" : "/login"} className="jd-profile"><span className="jd-avatar"><UserRound /></span><span className="jd-copy"><strong>{name}</strong><small>{user ? (credits?.plan ?? "Member") : "Sign in"}</small></span><ChevronDown className="jd-copy" /></Link>
    </aside>
    <div className="jd-main">
      <header className="jd-top"><Button variant="outline" size="icon" className="jd-icon" onClick={toggle} aria-label="Toggle sidebar" aria-controls="dashboard-sidebar" aria-expanded={mobileNav || !collapsed}>{collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}</Button>
        <div className="jd-ticker"><span className="jd-live"><Radio />{view === "search" ? "Health evidence" : "Educational briefs"}</span>{view === "search" ? <span className="je-ticker-label">Health news · Biomedical research</span> : <div className="jd-ticker-track"><div>{[...updates, ...updates].map((t, i) => <span key={i}>{t.title}</span>)}</div></div>}</div>
      </header>
      <main className="jd-content">{children ?? <><div className="jd-page-title"><div><small>Jeradin / {view === "search" ? "Research" : "Pathogens"}</small><h1>{view === "search" ? "Search Explorer" : "Pathogen Mapping"}</h1></div></div>
        {view === "search" ? <Suspense fallback={<p role="status">Loading health sources…</p>}><SearchExplorer /></Suspense> : <PathogenExplorer />}
        <form className="jd-ask" onSubmit={e => { e.preventDefault(); openAssistant(); }}><div><Microscope /><span><strong>Ask Jeradin AI</strong><small>Research and education only. Not medical advice.</small></span></div><div className="jd-ask-input"><input value={ask} onChange={e => setAsk(e.target.value)} placeholder="Ask about this research…" aria-label="Ask Jeradin" /><Button type="submit" size="icon" aria-label="Send" disabled={!ask.trim()}><Send /></Button></div></form></>}
      </main>
    </div>
  </div>;
}
