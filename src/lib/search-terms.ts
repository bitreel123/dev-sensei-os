// Turns an everyday question into the health terms worth searching: filler words are dropped and
// common lay names are widened to the medical names researchers use. Every phrase here is fixed text.
const FILLER = new Set('a an the of in on for to and or is are was were be been can could should would will do does did how what why when where which who whom have has had get gets getting got i me my we us our you your it its this that these those with about from by at as if there their they them people person someone anyone human humans cause causes caused causing happen happens mean means tell explain please information info vs versus into than then so not no any some'.split(' '));

export const SYNONYMS: string[][] = [
  ['stomach ulcer', 'gastric ulcer', 'peptic ulcer'],
  ['heart attack', 'myocardial infarction'],
  ['high blood pressure', 'hypertension'],
  ['low blood pressure', 'hypotension'],
  ['high blood sugar', 'hyperglycemia', 'hyperglycaemia'],
  ['high cholesterol', 'hypercholesterolemia', 'hypercholesterolaemia', 'hyperlipidemia'],
  ['heart failure', 'cardiac failure'],
  ['blood clot', 'thrombosis', 'thromboembolism'],
  ['kidney failure', 'renal failure', 'end-stage renal disease'],
  ['kidney stone', 'nephrolithiasis', 'renal calculi'],
  ['kidney cancer', 'renal cell carcinoma'],
  ['liver cancer', 'hepatocellular carcinoma'],
  ['bowel cancer', 'colorectal cancer', 'colon cancer'],
  ['womb cancer', 'endometrial cancer', 'uterine cancer'],
  ['tuberculosis', 'tb'],
  ['hiv', 'human immunodeficiency virus'],
  ['hpv', 'human papillomavirus'],
  ['covid-19', 'covid', 'sars-cov-2', 'coronavirus'],
  ['influenza', 'flu'],
  ['chickenpox', 'varicella'],
  ['shingles', 'herpes zoster'],
  ['whooping cough', 'pertussis'],
  ['lockjaw', 'tetanus'],
  ['mpox', 'monkeypox'],
  ['sleeping sickness', 'trypanosomiasis'],
  ['river blindness', 'onchocerciasis'],
  ['bilharzia', 'schistosomiasis'],
  ['elephantiasis', 'lymphatic filariasis'],
  ['typhoid', 'salmonella typhi'],
  ['heartburn', 'acid reflux', 'gastroesophageal reflux', 'gerd'],
  ['piles', 'hemorrhoids', 'haemorrhoids'],
  ['anemia', 'anaemia'],
  ['diarrhea', 'diarrhoea'],
  ['tumor', 'tumour'],
  ['leukemia', 'leukaemia'],
  ['edema', 'oedema'],
  ['miscarriage', 'spontaneous abortion', 'pregnancy loss'],
  ['period pain', 'menstrual pain', 'dysmenorrhea', 'dysmenorrhoea'],
  ['seizure', 'epilepsy', 'convulsion'],
  ['antibiotic resistance', 'antimicrobial resistance', 'amr'],
  ['pink eye', 'conjunctivitis'],
  ['painkiller', 'analgesic'],
  ['jaundice', 'hyperbilirubinemia'],
  ['prostate enlargement', 'benign prostatic hyperplasia'],
  ['sti', 'std', 'sexually transmitted infection', 'sexually transmitted disease'],
  ['uti', 'urinary tract infection'],
  ['copd', 'chronic obstructive pulmonary disease'],
  ['adhd', 'attention deficit hyperactivity disorder'],
  ['ptsd', 'post-traumatic stress disorder'],
  ['ibs', 'irritable bowel syndrome'],
  ['pcos', 'polycystic ovary syndrome'],
];

const words = (text: string) => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
// Plurals match their singular ("ulcers" finds "stomach ulcer"); used for matching only.
const stem = (t: string) => t.length > 3 && /[^su]s$/.test(t) && !t.endsWith('is') ? t.slice(0, -1) : t;
const PHRASES = SYNONYMS.flatMap(group => group.map(phrase => ({ group, words: words(phrase).map(stem) }))).sort((a, b) => b.words.length - a.words.length);

/** Each group is one idea the results must mention; its members are interchangeable names for it. */
export function searchGroups(query: string): string[][] {
  const tokens = words(query).slice(0, 24);
  const stems = tokens.map(stem);
  const groups = new Set<string[]>();
  const single = new Map<string, string[]>();
  let i = 0;
  while (i < tokens.length) {
    const at = i;
    const hit = PHRASES.find(p => p.words.every((w, k) => stems[at + k] === w));
    if (hit) { groups.add(hit.group); i += hit.words.length; continue; }
    const token = tokens[i];
    if (token && !FILLER.has(token)) { if (!single.has(token)) single.set(token, [token]); groups.add(single.get(token) ?? [token]); }
    i += 1;
  }
  return groups.size ? [...groups] : tokens.map(t => [t]);
}

/** True when the text mentions every idea in the search, under any of its names. */
export function matchesSearch(text: string, query: string): boolean {
  const content = text.toLowerCase();
  return searchGroups(query).every(group => group.some(phrase => content.includes(phrase)));
}

/** Splits listings into the last twelve months and everything earlier; undated items count as older. */
export function splitByRecency<T extends { published_at: string | null }>(entries: T[], now: string): { recent: T[]; older: T[] } {
  const cutoff = new Date(now).getTime() - 365 * 24 * 60 * 60 * 1000;
  const recent: T[] = []; const older: T[] = [];
  for (const entry of entries) (entry.published_at && new Date(entry.published_at).getTime() >= cutoff ? recent : older).push(entry);
  return { recent, older };
}
