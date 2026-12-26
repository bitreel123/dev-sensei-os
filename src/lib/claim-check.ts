// Two-part claim check (agreed with the blind-pilot reviewer for Round 2). Every claim gets two separate 0/1 scores:
//  (a) quote_match   – the quote is found word for word in the source text;
//  (b) claim_support – that quote alone supports the claim, no more strongly than the quote states it.
// Deterministic and conservative: a 0 means "needs a second look", never "the paper is wrong".
import { overstatesNullResult } from './publication-analysis';

export type ClaimScore = { quote_match: 0 | 1; claim_support: 0 | 1; reasons: string[] };
export type ClaimOutcome = 'supported' | 'not_supported' | 'insufficient_evidence';
export const INSUFFICIENT_LABEL = 'Insufficient evidence';

const squash = (s: string) => s.replace(/\s+/g, ' ').trim();
/** Word-for-word match: only runs of whitespace are ignored; letters, digits, case and punctuation must be identical. */
export function quoteMatchesExactly(quote: string, source: string | string[]): boolean {
  const q = squash(quote);
  if (q.length < 12) return false;
  return (Array.isArray(source) ? source : [source]).some(text => squash(text).includes(q));
}

const NEGATION = /\b(?:no|not|never|neither|nor|without|non|fail(?:s|ed)?|lack(?:s|ed)?|absence|unable|insignificant|nonsignificant)\b|n't\b/i;
const NULL_RESULT = /\b(?:no|not|without)\b[^.;]{0,40}\bsignifican(?:t|tly|ce)\b|\b(?:did|does|do) not differ\b|\bno (?:\w+ )?differences?\b/i;
const CAUSAL = /\b(?:caus(?:e[sd]?|ing)|leads? to|led to|results? in|resulted in|prevent(?:s|ed)?|cures?|cured|induc(?:e[sd]?|ing)|produc(?:e[sd]?|ing)|due to|because of|trigger(?:s|ed)?)\b/i;
const ASSOCIATION = /\b(?:associat\w+|correlat\w+|link(?:ed|s)?|relat(?:ed|ionship)|predict(?:s|ed|or|ors)?|risk factors?)\b/i;
const HEDGE = /\b(?:may|might|could|suggest(?:s|ed|ing)?|appears?|seem(?:s|ed)?|possibl[ey]|potential(?:ly)?|likely|probabl[ey]|trend(?:ed)? toward)\b/i;
const CERTAIN = /\b(?:proves?|proved|proven|demonstrat(?:es|ed)|confirm(?:s|ed)|establish(?:es|ed)|definitive(?:ly)?|clearly|shows? that|is effective|was effective)\b/i;
const UP = /\b(?:increas\w+|higher|greater|rais\w+|rose|elevat\w+|improv\w+|more|longer|gain\w*|better)\b/i;
const DOWN = /\b(?:decreas\w+|reduc\w+|lower\w*|fewer|less|declin\w+|drop\w*|fell|shorter|worse\w*|diminish\w+)\b/i;
// Labels such as "type 2 diabetes" or "phase 3" are names, not figures.
const LABELLED = /\b(?:type|phase|stage|grade|year|class|level|group|arm|cohort|sglt|covid|cov|il|hba)[\s-]?\d+\w*/gi;
const numbers = (s: string) => (s.replace(/&#x[0-9a-f]+;|&\w+;/gi, ' ').replace(LABELLED, ' ').match(/\d+(?:[.,]\d+)*/g) ?? []).map(n => n.replace(/,/g, '').replace(/\.0+$/, ''));
const UNITS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
// Figures written as words ("Forty-nine students") count as the same figure.
function wordNumbers(s: string): string[] {
  const found: string[] = [];
  const tokens = s.toLowerCase().match(/[a-z]+/g) ?? [];
  tokens.forEach((token, i) => {
    const ten = TENS.indexOf(token); const unit = UNITS.indexOf(token);
    if (ten >= 2) { const next = UNITS.indexOf(tokens[i + 1] ?? ''); found.push(String(ten * 10)); if (next >= 1 && next <= 9) found.push(String(ten * 10 + next)); }
    else if (unit >= 0) found.push(String(unit));
  });
  return found;
}

/** Does the quote, read on its own, support the claim? Returns the reasons it does not. */
export function claimSupportReasons(claim: string, quote: string): string[] {
  const reasons: string[] = [];
  const has = new Set([...numbers(quote), ...wordNumbers(quote)]);
  const extra = [...new Set(numbers(claim))].filter(n => !has.has(n));
  if (extra.length) reasons.push(`The claim gives a figure the quote does not contain (${extra.slice(0, 3).join(', ')}).`);
  if (overstatesNullResult(claim, quote)) reasons.push('The quote reports no statistically significant difference; the claim states equivalence.');
  else if (NULL_RESULT.test(quote) && !NEGATION.test(claim)) reasons.push('The quote reports no significant difference; the claim leaves that out.');
  if (CAUSAL.test(claim) && !CAUSAL.test(quote) && ASSOCIATION.test(quote)) reasons.push('The quote reports an association; the claim states cause and effect.');
  if (HEDGE.test(quote) && !HEDGE.test(claim) && CERTAIN.test(claim)) reasons.push('The quote is tentative; the claim is stated as certain.');
  if (!NEGATION.test(quote) && !NEGATION.test(claim) && ((UP.test(claim) && !UP.test(quote) && DOWN.test(quote)) || (DOWN.test(claim) && !DOWN.test(quote) && UP.test(quote)))) reasons.push('The claim and the quote point in opposite directions.');
  return reasons;
}

/** Scores one claim against its quote and the text it was taken from. */
export function scoreClaim(claim: string, quote: string, source: string | string[]): ClaimScore {
  const matched = quoteMatchesExactly(quote, source);
  const reasons = matched ? claimSupportReasons(claim, quote) : ['The quote is not found word for word in the source text.'];
  return { quote_match: matched ? 1 : 0, claim_support: matched && reasons.length === 0 ? 1 : 0, reasons };
}

/** Insufficient evidence is its own outcome, scored separately: no usable quote exists for the claim. */
export function claimOutcome(score: ClaimScore | null, engineSupported: boolean): ClaimOutcome {
  if (!score) return 'insufficient_evidence';
  return engineSupported && score.claim_support === 1 ? 'supported' : 'not_supported';
}
