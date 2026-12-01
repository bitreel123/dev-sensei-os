import { citedSources, retrievalQuery, type AssistantReply, type AssistantSource } from './assistant';
import { plainText } from './health-evidence';

const MODELS = ['gemini-3.5-flash', 'gemini-2.5-flash'] as const;
type EpmcResult = { id?: string; source?: string; pmcid?: string; title?: string; journalTitle?: string; journalInfo?: { journal?: { title?: string } }; pubYear?: string; authorString?: string; abstractText?: string; doi?: string };

const SYSTEM = `You are the Jeradin research assistant for biomedical research and education.
Answer ONLY from the numbered sources supplied. Cite every factual sentence with markers like [1] or [2][4] that refer to those numbers.
Never invent studies, numbers, drugs or outcomes. If the sources do not cover part of the question, say so plainly in a "Gaps in the evidence" section.
Structure the answer in Markdown with short headings: Summary, Key evidence, How it affects the body (only if relevant), Treatments and research (only if relevant), Limitations, Gaps in the evidence.
Distinguish associations from demonstrated causes and note study designs when stated. Write in depth (400-900 words when sources allow). Do not give personal medical advice; this is for research and education.
Never mention which AI model or company produced the answer.`;

async function retrieve(question: string): Promise<AssistantSource[]> {
  const query = retrievalQuery(question);
  if (!query) return [];
  const params = new URLSearchParams({ query, format: 'json', resultType: 'core', pageSize: '8' });
  const res = await fetch(`https://www.ebi.ac.uk/europepmc/webservices/rest/search?${params}`, { headers: { Accept: 'application/json', 'User-Agent': 'JeradinHealthEvidence/1.0' } });
  if (!res.ok) throw new Error(`Literature search ${res.status}`);
  const json = await res.json() as { resultList?: { result?: EpmcResult[] } };
  return (json.resultList?.result ?? []).filter(r => r.title && r.abstractText).slice(0, 8).map((r, i) => {
    const pmcid = r.pmcid ?? null;
    return {
      n: i + 1,
      title: plainText(r.title ?? ''),
      journal: r.journalInfo?.journal?.title ?? r.journalTitle ?? 'Journal not stated',
      year: r.pubYear ?? '',
      authors: (r.authorString ?? '').slice(0, 160),
      url: pmcid ? `https://europepmc.org/article/PMC/${pmcid}` : `https://europepmc.org/article/${r.source ?? 'MED'}/${r.id ?? ''}`,
      evidenceId: r.source && r.id && /^[A-Z]{3}$/.test(r.source) && /^[a-zA-Z0-9._-]{1,80}$/.test(r.id) ? `research-${r.source}-${r.id}` : null,
      abstract: plainText(r.abstractText ?? '').slice(0, 2500),
    } as AssistantSource & { abstract: string };
  });
}

export async function askAssistant(question: string, history: { role: 'user' | 'assistant'; text: string }[]): Promise<AssistantReply> {
  const apiKey = process.env['GEMINI_API_KEY'];
  if (!apiKey) return { answer: '', sources: [], error: 'The research assistant is not configured yet.' };
  let sources: (AssistantSource & { abstract?: string })[] = [];
  try { sources = await retrieve(question); } catch (error) { console.error('assistant retrieval failed', error); }
  if (!sources.length) return { answer: '', sources: [], error: 'No open-access research matched this question. Try naming the disease, organ, pathogen or treatment more specifically.' };
  const sourceText = sources.map(s => `[${s.n}] ${s.title} (${s.journal}, ${s.year})\n${s.abstract}`).join('\n\n');
  const contents = [
    ...history.slice(-6).map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.text.slice(0, 4000) }] })),
    { role: 'user', parts: [{ text: `Sources:\n${sourceText}\n\nQuestion: ${question}` }] },
  ];
  const body = JSON.stringify({ systemInstruction: { parts: [{ text: SYSTEM }] }, contents, generationConfig: { temperature: 0.2, maxOutputTokens: 8000 } });
  for (const model of MODELS) {
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey }, body });
      if (!res.ok) { console.error(`assistant model ${model} failed`, res.status, (await res.text()).slice(0, 300)); continue; }
      const json = await res.json() as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
      const answer = (json.candidates?.[0]?.content?.parts?.map(p => p.text ?? '').join('').trim() ?? '').replace(/^(\s*)[•●▪]\s+/gm, '$1- ');
      if (!answer) continue;
      const clean = sources.map(({ abstract: _a, ...s }) => s);
      const cited = citedSources(answer, clean);
      return { answer, sources: cited.length ? cited : clean, error: null };
    } catch (error) { console.error(`assistant model ${model} error`, error); }
  }
  return { answer: '', sources: [], error: 'The assistant could not answer right now. Please try again.' };
}
