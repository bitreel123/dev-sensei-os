export const pathogenQueryPool = [
  'Malaria',
  'Dengue virus',
  'Tuberculosis',
  'Influenza virus',
  'HIV',
  'Hepatitis B',
  'Mpox',
  'Cholera',
  'COVID-19',
  'Measles',
  'Antimicrobial resistance',
] as const;

/** Rotate four distinct disease searches daily without changing during SSR hydration. */
export function pathogenQueriesForDate(date: Date) {
  const day = Math.floor(date.getTime() / 86_400_000);
  const offset = ((day % pathogenQueryPool.length) + pathogenQueryPool.length) % pathogenQueryPool.length;
  return Array.from({ length: 4 }, (_, index) => pathogenQueryPool[(offset + index) % pathogenQueryPool.length]!);
}
