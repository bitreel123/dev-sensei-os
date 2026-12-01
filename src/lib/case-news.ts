export type CaseNewsItem = { title: string; date: string; summary: string; response: string; url: string; source: string };

/** Picks short outbreak search terms from extracted pathogen names and the title. */
export function caseNewsTerms(pathogens: string[], title: string): string[] {
  const alias: Record<string, string> = { 'sars-cov-2': 'COVID-19', 'mycobacterium tuberculosis': 'tuberculosis', 'plasmodium falciparum': 'malaria', 'vibrio cholerae': 'cholera' };
  const out: string[] = [];
  for (const p of pathogens) {
    const k = p.toLowerCase().trim();
    const term = alias[k] ?? p.replace(/\(.*?\)/g, '').trim().split(/\s+/).slice(0, 2).join(' ');
    if (term.length > 2 && !out.some(t => t.toLowerCase() === term.toLowerCase())) out.push(term);
  }
  const diseases = ['measles', 'cholera', 'dengue', 'malaria', 'mpox', 'influenza', 'ebola', 'marburg', 'covid-19', 'tuberculosis', 'polio', 'yellow fever', 'diphtheria', 'anthrax', 'zika', 'chikungunya', 'meningitis', 'hepatitis', 'nipah', 'lassa', 'avian influenza', 'pertussis', 'typhoid'];
  const t = title.toLowerCase();
  for (const d of diseases) if (t.includes(d) && !out.some(x => x.toLowerCase() === d)) out.push(d);
  return out.slice(0, 4);
}
