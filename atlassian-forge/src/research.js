// Browser-independent action logic, with an injected HTTP client for Forge and tests.
export async function retrieveResearch(payload, fetcher) {
  const topic = typeof payload?.topic === 'string' ? payload.topic.trim() : '';
  if (!topic || topic.length > 200) {
    return { status: 'invalid_topic', message: 'Enter a biomedical topic between 1 and 200 characters.', papers: [] };
  }
  // Treat user input as words, not as Europe PMC query operators.
  const terms = topic.match(/[\p{L}\p{N}]+(?:[-'][\p{L}\p{N}]+)*/gu) || [];
  if (!terms.length) return { status: 'invalid_topic', message: 'Enter a biomedical topic.', papers: [] };
  const query = `(${terms.map((term) => `"${term}"`).join(' AND ')}) AND OPEN_ACCESS:y`;
  const url = `https://www.ebi.ac.uk/europepmc/webservices/rest/search?format=json&pageSize=8&resultType=core&query=${encodeURIComponent(query)}`;
  try {
    const response = await fetcher(url);
    if (!response.ok) return { status: 'unavailable', topic, message: 'Europe PMC is unavailable. Try again later; no evidence was retrieved.', papers: [] };
    const data = await response.json();
    const results = Array.isArray(data.resultList?.result) ? data.resultList.result : [];
    const papers = results.filter((paper) => paper.isOpenAccess === 'Y' && paper.title && paper.abstractText && (paper.pmcid || (paper.source && paper.id))).slice(0, 8).map((paper, index) => {
      const abstract = paper.abstractText.replace(/<[^>]*>/g, '').trim();
      const quote = abstract.split(/(?<=[.!?])\s+/).find((sentence) => sentence.length > 60) || abstract;
      return {
        citation: index + 1,
        title: paper.title,
        journal: paper.journalTitle || paper.journalInfo?.journal?.title || null,
        year: paper.pubYear || null,
        doi: paper.doi || null,
        pmcid: paper.pmcid || null,
        link: paper.pmcid ? `https://europepmc.org/article/PMC/${encodeURIComponent(paper.pmcid)}` : `https://europepmc.org/article/${encodeURIComponent(paper.source)}/${encodeURIComponent(paper.id)}`,
        quote,
        evidenceType: 'abstract',
      };
    }).filter((paper) => paper.quote);
    return {
      status: papers.length ? 'ok' : 'no_results', topic, papers,
      source: 'Europe PMC',
      limitations: 'Abstract excerpts only; not independently verified or a systematic review. Open access does not establish redistribution or AI-training rights. Not medical advice.',
    };
  } catch {
    return { status: 'unavailable', topic, message: 'The research search could not complete. Try again later; no evidence was retrieved.', papers: [] };
  }
}