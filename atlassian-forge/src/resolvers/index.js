import Resolver from '@forge/resolver';
import api, { route } from '@forge/api';

const resolver = new Resolver();

resolver.define('getEvidence', async ({ context }) => {
  const key = context.extension.issue.key;
  const res = await api.asApp().requestJira(route`/rest/api/3/issue/${key}?fields=summary`);
  if (!res.ok) return { error: `Could not read issue (${res.status})` };
  const summary = (await res.json()).fields?.summary || '';
  const q = `(${summary}) AND OPEN_ACCESS:y`;
  const url = `https://www.ebi.ac.uk/europepmc/webservices/rest/search?format=json&pageSize=5&resultType=core&query=${encodeURIComponent(q)}`;
  const pmc = await api.fetch(url);
  if (!pmc.ok) return { summary, error: `Research search failed (${pmc.status})` };
  const data = await pmc.json();
  const papers = (data.resultList?.result || []).map((p) => {
    const abs = (p.abstractText || '').replace(/<[^>]+>/g, '');
    const sentence = abs.split(/(?<=\.)\s+/).find((s) => s.length > 60) || abs.slice(0, 240);
    return {
      title: p.title,
      journal: p.journalTitle || p.bookOrReportDetails?.publisher || 'Open-access source',
      year: p.pubYear,
      quote: sentence,
      link: p.pmcid ? `https://europepmc.org/article/PMC/${p.pmcid}` : `https://europepmc.org/article/${p.source}/${p.id}`,
    };
  });
  return { summary, papers };
});

export const handler = resolver.getDefinitions();
