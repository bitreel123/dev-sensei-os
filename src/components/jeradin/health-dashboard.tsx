import { Suspense, useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Bug, ChevronDown, Database, Dna, Droplet, FileText, Microscope, PanelLeftClose, PanelLeftOpen, Radio, Search, Send, Bot, UserRound, X } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { LogoMark } from "./logo";
import { useAuth } from "@/hooks/use-auth";
import { DashboardAnatomy } from "./dashboard-anatomy";
import { pathogenTour } from "./dashboard-tour-data";
import { ReadFullReportLink } from "./report-article-page";
import { SearchExplorer } from "./search-explorer";
import { PathogenExplorer } from "./pathogen-explorer";
import askBackground from "@/assets/ask-jeradin-background.jpeg.asset.json";

type View = "search" | "pathogen" | "datasets" | "assistant";
const pathogenUpdates = [
  { category: "Malaria", title: "Malaria research: tracing the parasite from entry to blood stage", summary: "An educational brief connecting mosquito transmission, the liver stage, blood-cell infection and immune response.", age: "Brief 01" },
  { category: "Virology", title: "Respiratory viruses: transmission and tissue response", summary: "A pathogen brief covering entry through the airways and the local immune response. Findings depend on the specific virus.", age: "Brief 02" },
  { category: "Microbiology", title: "Antimicrobial resistance: mechanisms under investigation", summary: "A reading brief on how microbes evade treatments and how resistance is studied across populations.", age: "Brief 03" },
];
const nav = [{ id: "search" as View, label: "Search Explorer", icon: Search, to: "/app" as const }, { id: "pathogen" as View, label: "Pathogen Mapping", icon: Bug, to: "/pathogen" as const }, { id: "datasets" as View, label: "Datasets", icon: Database, to: "/datasets" as const }, { id: "assistant" as View, label: "AI Assistant", icon: Bot, to: "/assistant" as const }];


export function HealthDashboard({ view = "search", children }: { view?: View; children?: ReactNode }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [ask, setAsk] = useState("");
  const meta = user?.user_metadata ?? {};
  const name = [meta.username, meta.user_name, meta.full_name, meta.name].find((v): v is string => typeof v === "string" && v.trim().length > 0) ?? user?.email?.split("@")[0] ?? "Account";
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
  return <div className="jd-dash jd-topnav">
    <div className="jd-main">
      <header className="jd-top">
        <Link to="/" className="jd-top-brand"><LogoMark className="h-7 w-7 object-contain" /><strong>Jeradin</strong></Link>
        <nav className="jd-mobile-tabs" aria-label="Dashboard pages">{nav.map(n => <Link key={n.id} to={n.to} aria-current={view === n.id ? "page" : undefined} className={view === n.id ? "is-active" : ""}><span>{n.label}</span></Link>)}</nav>
        {user ? <Link to="/account" className="jd-account" title={name}><span className="jd-avatar">{typeof meta.avatar_url === "string" ? <img src={meta.avatar_url} alt="" /> : <UserRound />}</span><span className="jd-account-name">{name}</span></Link>
          : <div className="jd-auth"><Link to="/login" className="jd-signin">Sign in</Link><Link to="/signup" className="jd-signup">Sign up</Link></div>}
      </header>
      <main className="jd-content">{children ?? <>        {view === "search" ? <Suspense fallback={<p role="status">Loading health sources…</p>}><SearchExplorer /></Suspense> : <PathogenExplorer />}
        <form className="jd-ask jd-ask-hero" style={{ backgroundImage: `url(${askBackground.url})` }} onSubmit={e => { e.preventDefault(); openAssistant(); }}><div><Microscope /><span><strong>Ask Jeradin AI</strong><small>Research and education only. Not medical advice.</small></span></div><div className="jd-ask-input"><input value={ask} onChange={e => setAsk(e.target.value)} placeholder="Ask about this research…" aria-label="Ask Jeradin" /><Button type="submit" size="icon" aria-label="Send" disabled={!ask.trim()}><Send /></Button></div></form></>}
      </main>
    </div>
  </div>;
}
