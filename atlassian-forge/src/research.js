// Browser-independent research logic, with an injected HTTP client for Forge and tests.
const TYPOS = { tuberclosis: 'tuberculosis', tuberculsis: 'tuberculosis', gliblastoma: 'glioblastoma', glioblastma: 'glioblastoma', diabetis: 'diabetes', alzhiemer: 'alzheimer', cancr: 'cancer', resistence: 'resistance', maleria: 'malaria' };
const STOP = new Set(['or', 'and', 'the', 'a', 'an', 'of', 'for', 'in', 'on', 'to', 'with', 'task', 'research', 'study', 'todo', 'fix', 'review']);
export const JERADIN_URL = 'https://jeradin.com';

// Turns a Jira title such as "KAN-1 Tuberculosis drug resistance (or Gliblastoma)" into clean search words.
export function cleanTopic(raw) {
  const text = String(raw || '').replace(/\b[A-Z][A-Z0-9]+-\d+\b/g, ' ').replace(/\([^)]*\)|\[[^\]]*\]/g, ' ');
  const words = (text.match(/[\p{L}\p{N}]+(?:[-'][\p{L}\p{N}]+)*/gu) || [])
    .map((w) => TYPOS[w.toLowerCase()] || w)
    .filter((w) => !STOP.has(w.toLowerCase()));
  return words.slice(0, 8);
}

function decode(text) {
  return String(text).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/<[^>]*>/g, ' ').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
}

function firstFinding(abstract) {
  const sentences = abstract.split(/(?<=[.!?])\s+/).filter((s) => s.length > 60);
  return sentences.find((s) => /\b(found|show|suggest|indicat|conclu|result|associated|reveal|demonstrat)/i.test(s)) || sentences[0] || abstract;
}

export async function retrieveResearch(payload, fetcher, { size = 8, timeoutMs = 20000 } = {}) {
  const topic = typeof payload?.topic === 'string' ? payload.topic.trim() : '';
  if (!topic || topic.length > 200) {
    return { status: 'invalid_topic', message: 'Enter a biomedical topic between 1 and 200 characters.', papers: [] };
  }
  const terms = cleanTopic(topic);
  if (!terms.length) return { status: 'invalid_topic', topic, message: 'Enter a biomedical topic such as a disease, gene or drug.', papers: [] };
  const searched = terms.join(' ');
  // Words are quoted so user input never becomes a query operator; the sort keeps searches inside Forge's time limit.
  // Matching in titles keeps results on topic; newest-first sorting stays fast enough for Forge.
  const query = `(${terms.map((term) => `TITLE:"${term}"`).join(' AND ')}) AND OPEN_ACCESS:y`;
  const url = `https://www.ebi.ac.uk/europepmc/webservices/rest/search?format=json&pageSize=${Math.min(size + 2, 10)}&resultType=core&sort=${encodeURIComponent('P_PDATE_D desc')}&query=${encodeURIComponent(query)}`;
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    const response = await fetcher(url, controller ? { signal: controller.signal } : undefined);
    if (!response.ok) return { status: 'unavailable', topic, searched, message: 'The research source is unavailable. Try again later; no evidence was retrieved.', papers: [] };
    const data = await response.json();
    const results = Array.isArray(data.resultList?.result) ? data.resultList.result : [];
    const papers = results.filter((paper) => paper.isOpenAccess === 'Y' && paper.title && paper.abstractText && (paper.pmcid || (paper.source && paper.id))).slice(0, size).map((paper, index) => {
      const abstract = decode(paper.abstractText);
      const evidenceId = paper.source && paper.id ? `research-${paper.source}-${paper.id}` : null;
      return {
        citation: index + 1,
        title: decode(paper.title),
        journal: paper.journalTitle || paper.journalInfo?.journal?.title || null,
        year: paper.pubYear || null,
        doi: paper.doi || null,
        pmcid: paper.pmcid || null,
        citedBy: Number(paper.citedByCount) || 0,
        link: paper.pmcid ? `https://europepmc.org/article/PMC/${encodeURIComponent(paper.pmcid)}` : `https://europepmc.org/article/${encodeURIComponent(paper.source)}/${encodeURIComponent(paper.id)}`,
        jeradinLink: evidenceId ? `${JERADIN_URL}/evidence/${encodeURIComponent(evidenceId)}` : null,
        quote: firstFinding(abstract),
        abstract,
        evidenceType: 'abstract',
      };
    }).filter((paper) => paper.quote);
    return {
      status: papers.length ? 'ok' : 'no_results', topic, searched, papers,
      brief: buildBrief(papers),
      source: 'Europe PMC open-access literature',
      limitations: 'Abstract excerpts only; not independently verified or a systematic review. Open access does not establish redistribution or AI-training rights. Not medical advice.',
    };
  } catch {
    return { status: 'unavailable', topic, searched, message: 'The research search took too long or could not complete. Try a shorter topic; no evidence was retrieved.', papers: [] };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

// Deterministic brief: every line is an exact quotation tied to its numbered paper, so nothing is invented.
export function buildBrief(papers) {
  if (!papers.length) return null;
  const years = papers.map((p) => Number(p.year)).filter(Boolean);
  return {
    paperCount: papers.length,
    yearRange: years.length ? `${Math.min(...years)}–${Math.max(...years)}` : null,
    totalCitations: papers.reduce((sum, p) => sum + p.citedBy, 0),
    keyFindings: papers.slice(0, 3).map((p) => ({ citation: p.citation, text: p.quote })),
  };
}
