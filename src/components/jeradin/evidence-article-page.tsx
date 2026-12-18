import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, CircleCheck, CircleSlash, Info, Share2, Stethoscope, ChartNoAxesCombined, ArrowUpRight, Loader2, RefreshCw, ZoomIn } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { DashboardAnatomy } from './dashboard-anatomy';
import { extractIntelligence, evidenceAnatomy } from '@/lib/evidence-intelligence';
import { evidenceDate } from './search-explorer';
import { EvidenceVisual } from './evidence-visual';
import { fullTextQuery } from '@/lib/health-evidence.queries';
import type { EvidenceEntry } from '@/lib/health-evidence';
import type { ArticleBlock } from '@/lib/health-article';
import { AnalysisGate, AnalysisSources, BiotechPanel, BodyAnatomyPanel, CasesPanel, DossierPanel, DrugsPanel, MolecularPanel, OverviewReport, TrainingPanel, usePublicationAnalysis } from './publication-tabs';
import { AddToDataset } from './add-to-dataset';
import { trainingGate } from '@/lib/publication-analysis';

const tabs = [['overview', 'Overview'], ['anatomy', 'Body anatomy'], ['cases', 'Cases'], ['molecular', 'Molecular lab'], ['biotech', 'Biotech sciences'], ['drugs', 'Drug development'], ['data', 'Data & figures'], ['training', 'AI training data'], ['dossier', 'PDF report'], ['details', 'Publication details']] as const;
export type Tab = typeof tabs[number][0];
const AI_TABS: Tab[] = ['overview', 'anatomy', 'cases', 'molecular', 'biotech', 'drugs', 'training', 'dossier', 'details'];
export const isTab = (v: unknown): v is Tab => tabs.some(([id]) => id === v);
function ContentBlock({ block, index }: { block: ArticleBlock; index: number }) {
  if (block.type === 'h') return <h2 id={`article-section-${index}`}>{block.text}</h2>;
  if (block.type === 'p') return <div id={`article-section-${index}`} className="je-reading-paragraph"><p>{block.text}</p>{block.links.length > 0 && <div className="je-inline-links">{block.links.map((link, i) => <a key={i} href={link.url} target="_blank" rel="noreferrer">{link.text}<ArrowUpRight size={12} /></a>)}</div>}</div>;
  if (block.type === 'table') return <figure className="je-article-table"><figcaption>{block.text || 'Data table'}</figcaption><div tabIndex={0} role="region" aria-label={block.text || 'Data table'}><table><tbody>{block.rows.map((row, i) => <tr key={i}>{row.map((cell, j) => cell.header ? <th key={j} colSpan={cell.colspan} rowSpan={cell.rowspan} scope="col">{cell.text}</th> : <td key={j} colSpan={cell.colspan} rowSpan={cell.rowspan}>{cell.text}</td>)}</tr>)}</tbody></table></div></figure>;
  return <figure className="je-article-figure">{block.image ? <Dialog><DialogTrigger asChild><Button variant="ghost" className="je-figure-open" aria-label="Enlarge article figure"><img src={block.image} alt={block.text || 'Publication figure'} loading="lazy" /><ZoomIn /></Button></DialogTrigger><DialogContent className="je-image-dialog"><DialogTitle>Article figure</DialogTitle><img src={block.image} alt={block.text || 'Publication figure'} /><p>{block.text}</p></DialogContent></Dialog> : <p className="je-figure-unavailable">The publisher’s image file is unavailable.</p>}<figcaption>{block.text}</figcaption></figure>;
}
export function EvidenceArticlePage({ entry, initialTab }: { entry: EvidenceEntry; initialTab?: string }) {
  const [tab, setTab] = useState<Tab>(isTab(initialTab) ? initialTab : 'overview');
  const analysis = usePublicationAnalysis(entry.id, AI_TABS.includes(tab));
  const [shareNotice, setShareNotice] = useState('');
  const gate = analysis.data ? trainingGate(analysis.data) : null;
  const full = useQuery({ ...fullTextQuery(entry.id), ...(entry.article_content ? { initialData: entry.article_content } : {}) });
  const content = full.data;
  const mentions = content ? extractIntelligence(content) : [];
  const stages = evidenceAnatomy(mentions);
  const paragraphs = entry.summary ? entry.summary.split(/\n\n+/) : [];
  const blocks = content?.blocks ?? [];
  const visuals = blocks.flatMap((block, index) => block.type === 'figure' || block.type === 'table' ? [{ block, index }] : []);
  const firstFigure = blocks.find(b => b.type === 'figure' && b.image);
  const headings = blocks.flatMap((block, index) => block.type === 'h' ? [{ text: block.text, index }] : []);
  const share = async () => {
    try { if (navigator.share) await navigator.share({ title: entry.title, url: location.href }); else { await navigator.clipboard.writeText(location.href); setShareNotice('Link copied'); } } catch { setShareNotice('Unable to share this link.'); }
  };
  return <article className="jd-article je-reader">
    <div className="jd-article-bar flex-wrap gap-3"><Link to="/app" className="jd-back"><ArrowLeft />Search Explorer</Link><div className="flex flex-wrap items-center gap-2"><AddToDataset entry={entry} /><Button variant="ghost" size="sm" onClick={() => void share()}><Share2 />Share</Button>{shareNotice && <small role="status">{shareNotice}</small>}</div></div>
    <header className="je-reader-heading"><small>{entry.kind === 'news' ? 'Health news' : 'Biomedical research'}</small><h1>{entry.title}</h1><div className="je-reader-byline"><time>{evidenceDate(entry.published_at)}</time><span>{entry.authors || entry.source}</span></div>{gate && <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-left text-xs text-muted-foreground" data-testid="training-gate"><span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 font-semibold ${gate.suitable ? 'border-foreground bg-foreground text-background' : 'border-border bg-background text-foreground'}`}>{gate.suitable ? <CircleCheck className="size-3.5" /> : <CircleSlash className="size-3.5" />}{gate.label}</span><span className="min-w-0">{gate.detail}</span></p>}</header>
    <EvidenceVisual entry={entry} image={firstFigure?.type === 'figure' ? firstFigure.image : entry.featured_image} className="je-reader-cover" />
    <nav className="jd-article-tabs" role="tablist" aria-label="Report sections">{tabs.map(([id, label]) => <Button variant="ghost" key={id} id={`article-tab-${id}`} role="tab" aria-selected={tab === id} aria-controls="article-panel" className={tab === id ? 'is-active' : ''} onClick={() => setTab(id)}>{label}</Button>)}</nav>
    <div className="jd-article-grid"><div className="jd-article-main" id="article-panel" role="tabpanel" aria-labelledby={`article-tab-${tab}`}>
      {tab === 'overview' && <section className="je-reading"><h2>Overview</h2>{paragraphs.map((p, i) => <p className="je-abstract" key={i}>{p}</p>)}{analysis.isPending ? <p role="status" className="je-loading"><Loader2 className="animate-spin" />Building the in-depth report…</p> : analysis.data?.analysis && <OverviewReport r={{ ...analysis.data, analysis: analysis.data.analysis }} />}{content && <h2>Full publication</h2>}
        {full.isPending ? <p role="status" className="je-loading"><Loader2 className="animate-spin" />Retrieving article sections and figures…</p> : content ? <>{content.mediaNotice && <p className="je-availability">{content.mediaNotice}</p>}{blocks.map((block, index) => <ContentBlock key={index} block={block} index={index} />)}<footer className="je-reading-end">End of article · {visuals.filter(v => v.block.type === 'figure').length} figures · {visuals.filter(v => v.block.type === 'table').length} tables</footer></> : <div className="je-availability"><strong>Complete content is not available for republication.</strong><p>{entry.kind === 'news' ? 'This publisher shares a summary through its feed. Jeradin cannot reproduce the rest without permission.' : 'The publication did not provide a reusable complete manuscript, or its content service could not be reached.'}</p><Button variant="ghost" size="sm" onClick={() => void full.refetch()} disabled={full.isFetching}><RefreshCw />Retry retrieval</Button></div>}
        <aside className="pub-details-card" aria-label="Publication details summary"><h3 className="pub-h">Publication details</h3><dl className="jd-facts"><div><dt>Publisher</dt><dd>{content?.credit || entry.source}</dd></div>{entry.authors && <div><dt>Authors</dt><dd>{entry.authors}</dd></div>}<div><dt>Published</dt><dd>{evidenceDate(entry.published_at)}</dd></div>{entry.doi && <div><dt>DOI</dt><dd>{entry.doi}</dd></div>}{content?.license && <div><dt>Reuse terms</dt><dd>{content.license}</dd></div>}<div><dt>Original</dt><dd><a href={entry.source_url} target="_blank" rel="noreferrer">{entry.source_url}</a></dd></div></dl><Button variant="outline" size="sm" onClick={() => setTab('details')}>All details and sources</Button></aside>
      </section>}
      {tab === 'data' && <section className="je-reading"><h2><ChartNoAxesCombined />Data & figures</h2>{full.isPending ? <p role="status">Retrieving article data…</p> : visuals.length ? visuals.map(v => <ContentBlock key={v.index} block={v.block} index={v.index} />) : <p>No reusable figures or tables were supplied for this article.</p>}<p className="jd-a-note">Published tables and figures are preserved, not a validated AI-training dataset.</p></section>}
      {tab === 'anatomy' && <section className="je-reading"><h2><Stethoscope />Body anatomy</h2><div className="pub-atlas"><DashboardAnatomy stages={stages} /></div><AnalysisGate query={analysis}>{r => <BodyAnatomyPanel r={r} />}</AnalysisGate></section>}
      {tab === 'cases' && <section className="je-reading"><h2>Cases</h2><p className="pub-lead">Previous and current cases, where and when they happened, and the response reported in this publication.</p><AnalysisGate query={analysis}>{r => <CasesPanel r={r} title={entry.title} />}</AnalysisGate></section>}
      {tab === 'molecular' && <section className="je-reading"><h2>Molecular lab</h2><p className="pub-lead">Assays, biomarkers, genes, proteins and measurements reported in this publication.</p><AnalysisGate query={analysis}>{r => <MolecularPanel r={r} />}</AnalysisGate></section>}
      {tab === 'biotech' && <section className="je-reading"><h2>Biotech sciences</h2><p className="pub-lead">Technologies, platforms and methods used or proposed in this publication.</p><AnalysisGate query={analysis}>{r => <BiotechPanel r={r} />}</AnalysisGate></section>}
      {tab === 'drugs' && <section className="je-reading"><h2>Drug development</h2><p className="pub-lead">Drugs, vaccines and interventions in this publication, compared side by side.</p><AnalysisGate query={analysis}>{r => <DrugsPanel r={r} />}</AnalysisGate></section>}
      {tab === 'training' && <section className="je-reading"><h2>AI training data</h2><AnalysisGate query={analysis}>{r => <TrainingPanel r={r} entry={entry} />}</AnalysisGate></section>}
      {tab === 'dossier' && <section className="je-reading"><h2>PDF report</h2><AnalysisGate query={analysis}>{r => <DossierPanel r={r} entry={entry} />}</AnalysisGate></section>}
      {tab === 'details' && <section className="je-reading"><h2><Info />Publication details</h2><dl className="jd-facts"><div><dt>Type</dt><dd>{entry.kind === 'news' ? 'News' : 'Research'}</dd></div><div><dt>Published</dt><dd>{evidenceDate(entry.published_at)}</dd></div>{entry.authors && <div><dt>Authors</dt><dd>{entry.authors}</dd></div>}{entry.doi && <div><dt>DOI</dt><dd>{entry.doi}</dd></div>}<div><dt>Availability</dt><dd>{content ? 'Complete permitted article content' : 'Publisher summary or abstract'}</dd></div>{content?.license && <div><dt>Reuse terms</dt><dd>{content.license}</dd></div>}</dl>{content?.licenseUrl && <a href={content.licenseUrl} target="_blank" rel="noreferrer">View reuse terms <ArrowUpRight size={14} /></a>}<dl className="jd-facts"><div><dt>Publisher</dt><dd>{content?.credit || entry.source}</dd></div><div><dt>Original publication</dt><dd><a href={entry.source_url} target="_blank" rel="noreferrer">{entry.source_url}</a></dd></div>{entry.doi && <div><dt>DOI link</dt><dd><a href={`https://doi.org/${entry.doi}`} target="_blank" rel="noreferrer">https://doi.org/{entry.doi}</a></dd></div>}{entry.pmcid && <div><dt>PMC ID</dt><dd>{entry.pmcid}</dd></div>}<div><dt>Retrieved</dt><dd>{evidenceDate(entry.fetched_at)}</dd></div></dl>{analysis.isPending ? <p role="status" className="je-loading"><Loader2 className="animate-spin" />Loading sources for the structured report…</p> : <AnalysisSources r={analysis.data} />}</section>}
      </div><aside className="jd-article-side"><div className="je-reader-aside">{tab === 'overview' && headings.length > 0 && <nav aria-label="Article contents"><h3>In this article</h3>{headings.map(h => <a key={h.index} href={`#article-section-${h.index}`}>{h.text}</a>)}</nav>}</div></aside></div>
  </article>;
}
