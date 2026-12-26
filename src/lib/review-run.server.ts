import { finalizeReview, REVIEW_ENGINE_VERSION, stripMetadata, type RawReview, type ReviewResult } from './review-run';

// One pinned model, no fallback and temperature 0: a review run must use a single engine version from start to finish.
const PINNED_MODEL = 'gemini-3.5-flash';
const S = { type: 'STRING' } as const;
const schema = { type: 'OBJECT', properties: { claim: S, verdict: S, quote: S, measured_result: S, authors_conclusion: S, conclusion_quote: S, reason: S }, required: ['claim', 'verdict', 'quote', 'measured_result', 'authors_conclusion', 'conclusion_quote', 'reason'] };
const SYSTEM = `You check ONE claim against ONE abstract. You see only the abstract text; use nothing else.
Rules:
- "claim": if a target claim is given, repeat it unchanged. If none is given, write the single main measured result of the abstract as a one-sentence claim, no stronger than the abstract states it.
- "quote": the ONE sentence (or contiguous part of a sentence, 12-400 characters) of the abstract that reports the measured result most relevant to the claim. Copy it character for character. Never join separate sentences, never paraphrase, never fix typos. Prefer a Results sentence over a Conclusions sentence.
- "verdict": "supported" only if that quote ALONE establishes the claim at the same strength. "not_supported" if the abstract addresses the claim but the quote does not establish it (different figure, different direction, different outcome or population, association stated as causation, tentative wording stated as certain, or a result of "no statistically significant difference" stated as equivalent, comparable, similar or "as effective as"). "insufficient_evidence" if no sentence of the abstract addresses the claim at all; then "quote" is an empty string.
- "measured_result": what the quote itself establishes, in plain words, never stronger than the quote. Empty for insufficient_evidence.
- "authors_conclusion": what the AUTHORS conclude or interpret, restated and attributed to them, with "conclusion_quote" copied character for character from the abstract. Both empty strings when the abstract states no conclusion. Never mix the authors' conclusion into measured_result.
- "reason": one sentence explaining the verdict.`;

async function fingerprint(): Promise<string> {
  const bytes = new TextEncoder().encode(`${REVIEW_ENGINE_VERSION}\n${PINNED_MODEL}\n${SYSTEM}\n${JSON.stringify(schema)}`);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].slice(0, 6).map(b => b.toString(16).padStart(2, '0')).join('');
}

export async function reviewAbstract(input: { text: string; claim: string; blind: boolean }): Promise<{ result: ReviewResult | null; error: string | null }> {
  const apiKey = process.env['GEMINI_API_KEY'];
  if (!apiKey) return { result: null, error: 'The review engine is not configured.' };
  const { text, removed } = input.blind ? stripMetadata(input.text) : { text: input.text.replace(/\s+\n/g, '\n').trim(), removed: 0 };
  if (text.length < 80) return { result: null, error: 'There is too little abstract text to review.' };
  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: SYSTEM }] },
    contents: [{ role: 'user', parts: [{ text: `Target claim: ${input.claim.trim() || '(none given)'}\n\nAbstract:\n${text}` }] }],
    generationConfig: { temperature: 0, responseMimeType: 'application/json', responseSchema: schema, maxOutputTokens: 4000 },
  });
  const started = Date.now();
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${PINNED_MODEL}:generateContent`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey }, body });
    if (!res.ok) { console.error('review engine failed', res.status, (await res.text()).slice(0, 300)); return { result: null, error: 'The review engine could not process this abstract. Please run it again.' }; }
    const json = await res.json() as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    const raw = JSON.parse(json.candidates?.[0]?.content?.parts?.map(p => p.text ?? '').join('') ?? '') as RawReview;
    const processing_ms = Date.now() - started;
    return { error: null, result: { ...finalizeReview(raw, text, input.claim), text_used: text, metadata_removed: removed, blind: input.blind, engine_version: REVIEW_ENGINE_VERSION, engine_fingerprint: await fingerprint(), processing_ms, processed_at: new Date().toISOString() } };
  } catch (error) {
    console.error('review engine error', error);
    return { result: null, error: 'The review engine could not process this abstract. Please run it again.' };
  }
}
