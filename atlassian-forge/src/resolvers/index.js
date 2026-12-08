import Resolver from '@forge/resolver';
import api, { route } from '@forge/api';
import { retrieveResearch } from '../research.js';

const resolver = new Resolver();
const fetcher = (url, init) => api.fetch(url, init);

resolver.define('getEvidence', async ({ context }) => {
  const key = context.extension.issue.key;
  const res = await api.asApp().requestJira(route`/rest/api/3/issue/${key}?fields=summary`);
  if (!res.ok) return { status: 'unavailable', message: `Could not read this Jira issue (${res.status}).`, papers: [] };
  const summary = (await res.json()).fields?.summary || '';
  return retrieveResearch({ topic: summary.slice(0, 200) }, fetcher, { size: 6 });
});

resolver.define('searchTopic', async ({ payload }) => retrieveResearch({ topic: String(payload?.topic || '').slice(0, 200) }, fetcher, { size: 8 }));

export const handler = resolver.getDefinitions();
