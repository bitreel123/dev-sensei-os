// Reviewer workspace: blind, repeatable scoring of pasted abstracts with the two-part claim check.
import { claimOutcome, quoteMatchesExactly, scoreClaim, type ClaimOutcome } from './claim-check';
import { ENGINE_NAME, overstatesNullResult } from './publication-analysis';

// Bumped by hand whenever the review rules or engine settings change, so two runs are comparable only at one version.
export const REVIEW_ENGINE_VERSION = 'JEE-R2.0';
export const REVIEW_SCHEMA = 'jeradin.review-run/1';
export const MAX_ABSTRACTS = 24;
export const MAX_ABSTRACT_CHARS = 8000;
export const MAX_CLAIM_CHARS = 600;

export type RawReview = { claim?: string; verdict?: string; quote?: string; measured_result?: string; authors_conclusion?: string; conclusion_quote?: string; reason?: string };
export type ReviewResult = {
  claim: string; claim_source: 'reviewer' | 'engine'; outcome: ClaimOutcome;
  quote: string; quote_match: 0 | 1 | null; claim_support: 0 | 1 | null; reasons: string[];
  measured_result: string; authors_conclusion: string; conclusion_quote: string;
  text_used: string; metadata_removed: number; blind: boolean;
  engine_version: string; engine_fingerprint: string; processing_ms: number; processed_at: string;
};
export type ReviewItem = {
  id: string; label: string; text: string; claim: string;
  status: 'pending' | 'running' | 'done' | 'failed'; error?: string; result?: ReviewResult;
  review_ms: number; reviewer_quote_match: 0 | 1 | null; reviewer_claim_support: 0 | 1 | null; note: string;
};

const META_LINE = /^\s*(?:pmid|pmcid|doi|issn|nihmsid|copyright|©|\(c\)|author information|collaborators?|conflicts? of interest|competing interests?|erratum|comment in|comment on|update of|free (?:pmc|article)|epub|published|received|accepted|keywords?|key words|trial registration|clinical trial registration|funding|funded by|supported by|corresponding author|correspondence|e-?mail|affiliations?|©?\s*\d{4} (?:the authors?|elsevier|wiley|springer))\b/i;
const CITATION_LINE = /^\s*(?:\d+\.\s+)?[A-Z][\w .&-]{2,80}\.\s+(?:19|20)\d{2}[^\n]{0,40}[;:]\s*\d+/;
const AUTHOR_LINE = /(?:\(\d+\)[,.;]?\s*){2,}|^\s*\(\d+\)\s*\S/;
const LINK = /https?:\/\/\S+|\b\S+@\S+\.\w{2,}\b/;
const ABSTRACT_START = /^\s*(?:abstract|background|introduction|objectives?|aims?|purpose|importance|context|methods?|rationale)\b\s*[:.]?/i;
const INLINE = /\s*\((?:[^()]*?(?:ClinicalTrials\.gov|Funded by|NCT\d{6,}|ISRCTN\d+|EudraCT)[^()]*)\)\.?/gi;
const isMeta = (line: string) => META_LINE.test(line) || CITATION_LINE.test(line) || AUTHOR_LINE.test(line) || (LINK.test(line) && line.length < 200);

/** Blind mode: removes title, journal, authors, affiliations, identifiers, funding and registration lines so the engine sees the abstract alone. */
export function stripMetadata(input: string): { text: string; removed: number } {
  const paragraphs = input.replace(/\r/g, '').split(/\n\s*\n/).map(p => p.split('\n').map(l => l.trim()).filter(Boolean)).filter(p => p.length);
  let removed = 0;
  const cleaned = paragraphs.map(lines => { const kept = lines.filter(l => !isMeta(l)); removed += lines.length - kept.length; return { text: kept.join(' '), hadMeta: kept.length < lines.length }; });
  // A pasted record usually opens with citation, title and authors: once header metadata is seen, drop what precedes the abstract body.
  const body = cleaned.findIndex(p => p.text.length >= 300 || ABSTRACT_START.test(p.text));
  const headerSeen = body > 0 && cleaned.slice(0, body).some(p => p.hadMeta);
  const kept = cleaned.filter((p, i) => { if (!p.text) return false; if (headerSeen && i < body) { removed += 1; return false; } return true; });
  const text = kept.map(p => p.text).join('\n\n').replace(INLINE, () => { removed += 1; return ''; }).replace(/^\s*abstract\s*[:.]?\s*/i, '').trim();
  return { text, removed };
}

/** Turns the engine's answer into the final record. The two scores are computed here, never taken from the engine. */
export function finalizeReview(raw: RawReview, text: string, targetClaim: string): Pick<ReviewResult, 'claim' | 'claim_source' | 'outcome' | 'quote' | 'quote_match' | 'claim_support' | 'reasons' | 'measured_result' | 'authors_conclusion' | 'conclusion_quote'> {
  const claim = targetClaim.trim() || (raw.claim ?? '').trim();
  const quote = (raw.quote ?? '').trim();
  const conclusionQuote = (raw.conclusion_quote ?? '').trim();
  const conclusionOk = quoteMatchesExactly(conclusionQuote, text);
  const shared = { claim, claim_source: targetClaim.trim() ? 'reviewer' as const : 'engine' as const, authors_conclusion: conclusionOk ? (raw.authors_conclusion ?? '').trim() : '', conclusion_quote: conclusionOk ? conclusionQuote : '' };
  const reason = (raw.reason ?? '').trim();
  if (!claim || !quote || /insufficient/i.test(raw.verdict ?? '')) {
    return { ...shared, outcome: 'insufficient_evidence', quote: '', quote_match: null, claim_support: null, reasons: [reason || 'The abstract contains no sentence that addresses this claim.'], measured_result: '' };
  }
  const score = scoreClaim(claim, quote, text);
  const engineSupported = /^supported$/i.test((raw.verdict ?? '').trim());
  const outcome = claimOutcome(score, engineSupported);
  const reasons = [...score.reasons, ...(score.quote_match === 1 && !engineSupported && reason ? [reason] : [])];
  const measured = (raw.measured_result ?? '').trim();
  return { ...shared, outcome, quote, quote_match: score.quote_match, claim_support: outcome === 'supported' ? 1 : 0, reasons,
    measured_result: score.quote_match === 0 ? '' : !measured || overstatesNullResult(measured, quote) ? quote : measured };
}

export function summarizeRun(items: ReviewItem[]) {
  const done = items.filter(i => i.result);
  const count = (outcome: ClaimOutcome) => done.filter(i => i.result?.outcome === outcome).length;
  const scored = done.filter(i => i.result?.outcome !== 'insufficient_evidence');
  const sum = (pick: (i: ReviewItem) => number) => done.reduce((total, i) => total + pick(i), 0);
  return {
    abstracts: items.length, processed: done.length, supported: count('supported'), not_supported: count('not_supported'), insufficient_evidence: count('insufficient_evidence'),
    scored: scored.length, quote_match_total: scored.filter(i => i.result?.quote_match === 1).length, claim_support_total: scored.filter(i => i.result?.claim_support === 1).length,
    processing_ms_total: sum(i => i.result?.processing_ms ?? 0), review_ms_total: sum(i => i.review_ms),
  };
}

/** The single downloadable result file for a run. */
export function buildResultFile(items: ReviewItem[], createdAt: string) {
  const first = items.find(i => i.result)?.result;
  const fingerprints = [...new Set(items.flatMap(i => i.result ? [i.result.engine_fingerprint] : []))];
  return {
    schema: REVIEW_SCHEMA, created_at: createdAt,
    engine: { name: ENGINE_NAME, version: first?.engine_version ?? REVIEW_ENGINE_VERSION, fingerprints, single_version: fingerprints.length <= 1 },
    scoring_rules: {
      quote_match: '1 when the quote is found word for word in the abstract (only whitespace runs are ignored), otherwise 0.',
      claim_support: '1 when that quote alone supports the claim at the strength the claim states it, otherwise 0.',
      insufficient_evidence: 'Returned when no sentence in the abstract addresses the claim. These cases carry no 0/1 scores and are counted separately.',
      timing: 'processing_ms is engine time measured on the server. review_ms is active human review time from the reviewer\'s own timer. They are never combined.',
      review_status: 'Automated output. Not expert-reviewed until a reviewer records their own scores.',
    },
    summary: summarizeRun(items),
    abstracts: items.map((item, index) => ({
      number: index + 1, label: item.label || `Abstract ${index + 1}`, status: item.status, ...(item.error ? { error: item.error } : {}),
      target_claim: item.claim || null, ...(item.result ?? { text_submitted: item.text }),
      review_ms: item.review_ms, reviewer_quote_match: item.reviewer_quote_match, reviewer_claim_support: item.reviewer_claim_support, reviewer_note: item.note,
    })),
  };
}
export const formatDuration = (ms: number) => { const s = Math.round(ms / 1000); return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s`; };
