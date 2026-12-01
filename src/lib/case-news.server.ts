import { plainText } from './health-evidence';
import type { CaseNewsItem } from './case-news';

type Don = { Title?: string; PublicationDateAndTime?: string; UrlName?: string; Summary?: string | null; Overview?: string | null; Response?: string | null };

export async function loadCaseNews(terms: string[]): Promise<CaseNewsItem[]> {
  const seen = new Set<string>();
  const items: CaseNewsItem[] = [];
  for (const term of terms) {
    const safe = term.replace(/'/g, "''");
    const params = new URLSearchParams({ $filter: `contains(Title,'${safe}')`, $orderby: 'PublicationDateAndTime desc', $top: '4', $select: 'Title,PublicationDateAndTime,UrlName,Summary,Overview,Response' });
    try {
      const res = await fetch(`https://www.who.int/api/news/diseaseoutbreaknews?${params}`, { headers: { Accept: 'application/json', 'User-Agent': 'JeradinHealthEvidence/1.0' } });
      if (!res.ok) { console.error('case news failed', res.status); continue; }
      const json = await res.json() as { value?: Don[] };
      for (const d of json.value ?? []) {
        if (!d.UrlName || seen.has(d.UrlName)) continue;
        seen.add(d.UrlName);
        items.push({
          title: plainText(d.Title ?? ''),
          date: d.PublicationDateAndTime ?? '',
          summary: plainText(d.Summary || d.Overview || ''),
          response: plainText(d.Response ?? ''),
          url: `https://www.who.int/emergencies/disease-outbreak-news/item/${d.UrlName}`,
          source: 'WHO Disease Outbreak News',
        });
      }
    } catch (error) { console.error('case news error', error); }
  }
  return items.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8);
}
