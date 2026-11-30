// Educational illustrations for structures and pathogens named in a publication.
const organPaths: Record<string, string> = {
  lung: 'M30 10v30M30 30c-6 2-18 6-20 28 0 6 4 8 10 6 8-3 10-14 10-34M30 30c6 2 18 6 20 28 0 6-4 8-10 6-8-3-10-14-10-34',
  heart: 'M30 58C10 44 6 32 10 22c4-9 15-10 20-2 5-8 16-7 20 2 4 10 0 22-20 36z',
  brain: 'M20 18c-8 0-12 8-9 14-5 4-3 14 4 15 1 7 10 10 15 5 5 5 14 2 15-5 7-1 9-11 4-15 3-6-1-14-9-14-2-6-12-7-15-1-3-6-13-5-15 1z M30 17v36',
  liver: 'M8 28c0-10 14-14 30-12 12 1 16 6 14 12-3 8-14 10-22 18-6 6-14 4-18-2-3-5-4-10-4-16z',
  kidney: 'M24 10c-10 0-14 12-14 22s4 22 14 22c6 0 8-6 6-12-2-4-2-8 0-12 2-6 0-20-6-20z M44 10c10 0 14 12 14 22s-4 22-14 22',
  blood: 'M30 8C22 22 14 32 14 42a16 16 0 0032 0C46 32 38 22 30 8z',
  gut: 'M16 14h28c6 0 6 8 0 8H18c-6 0-6 8 0 8h26c6 0 6 8 0 8H18c-6 0-6 8 0 8h26',
  skin: 'M6 24h48M6 34h48M6 44h48M14 24v-8M26 24v-10M38 24v-7M50 24v-9',
  bone: 'M18 12a5 5 0 10-6 6l30 30a5 5 0 106-6z',
  cell: 'M30 8a22 22 0 110 44 22 22 0 010-44zM30 22a8 8 0 110 16 8 8 0 010-16z',
};
const match = (name: string) => {
  const n = name.toLowerCase();
  if (/lung|alveol|pulmon|respirat|airway|bronch/.test(n)) return 'lung';
  if (/heart|cardi|myocard|coronar/.test(n)) return 'heart';
  if (/brain|neur|cerebr|spinal|nerv/.test(n)) return 'brain';
  if (/liver|hepat/.test(n)) return 'liver';
  if (/kidney|renal|nephr/.test(n)) return 'kidney';
  if (/blood|vascul|vessel|endotheli|plasma|serum|erythro|platelet|lymph/.test(n)) return 'blood';
  if (/gut|intestin|stomach|gastr|colon|bowel|digest/.test(n)) return 'gut';
  if (/skin|derm|mucos/.test(n)) return 'skin';
  if (/bone|joint|muscl|skelet/.test(n)) return 'bone';
  return 'cell';
};
export function OrganIllustration({ name }: { name: string }) {
  const key = match(name);
  return <svg viewBox="0 0 60 66" className={`pub-organ pub-organ-${key}`} role="img" aria-label={`Illustration of ${name}`}><path d={organPaths[key]} /></svg>;
}
export function PathogenIllustration({ kind, name }: { kind: string; name: string }) {
  const k = kind.toLowerCase();
  if (/bacter/.test(k)) return <svg viewBox="0 0 80 60" className="pub-microbe" role="img" aria-label={`Bacterium illustration: ${name}`}><rect x="14" y="20" width="44" height="20" rx="10" /><path d="M58 30c6-6 10 6 16 0M14 30c-6-6-8 6-12 2" fill="none" /><circle cx="30" cy="30" r="3" /><circle cx="42" cy="28" r="2" /></svg>;
  if (/parasit|fung/.test(k)) return <svg viewBox="0 0 80 60" className="pub-microbe" role="img" aria-label={`Microorganism illustration: ${name}`}><ellipse cx="40" cy="30" rx="24" ry="14" /><circle cx="34" cy="28" r="5" /><path d="M64 30c6 0 8 6 12 4" fill="none" /></svg>;
  return <svg viewBox="0 0 80 80" className="pub-microbe pub-virus" role="img" aria-label={`Virus illustration: ${name}`}>{Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return <g key={i}><line x1={40 + Math.cos(a) * 20} y1={40 + Math.sin(a) * 20} x2={40 + Math.cos(a) * 31} y2={40 + Math.sin(a) * 31} /><circle cx={40 + Math.cos(a) * 32} cy={40 + Math.sin(a) * 32} r="3" /></g>; })}<circle cx="40" cy="40" r="20" /><path d="M32 36c4 6 12-6 16 2" fill="none" /></svg>;
}
