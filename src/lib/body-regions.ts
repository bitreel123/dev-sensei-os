// Groups a named structure into a broad body region for the educational region map.
export const BODY_REGIONS = [
  ['head', 'Head & neck'], ['chest', 'Chest'], ['abdomen', 'Abdomen'], ['pelvis', 'Pelvis & urinary'], ['limbs', 'Limbs & skeleton'], ['whole', 'Whole body & cells'],
] as const;
export type BodyRegion = typeof BODY_REGIONS[number][0];
const RULES: [BodyRegion, RegExp][] = [
  ['head', /brain|cerebr|cerebell|neuron|neural|nervous|cranial|\beyes?\b|retin|ocular|\bears?\b|\bnose\b|nasal|\bmouth\b|\boral\b|tooth|teeth|dental|throat|pharyn|laryn|thyroid|\bhead\b|\bneck\b|mening|hippocamp|cortex|pituitar/i],
  ['chest', /lung|pulmon|alveol|bronch|airway|respirat|heart|cardi|myocard|coronar|aort|thorac|pleur|breast|o?esophag|trachea|thymus|\bchest\b/i],
  ['pelvis', /bladder|\burin|\buter|ovar|prostat|\btest(?:is|es|icular)\b|cervix|vagin|\brect(?:um|al)\b|pelvi|reproduct|placent/i],
  ['abdomen', /liver|hepat|stomach|gastr|intestin|bowel|\bcolon(?:ic)?\b|colorectal|pancrea|spleen|gallbladder|\bbil(?:e|iary)\b|kidney|renal|nephr|\bgut\b|duoden|ileum|abdom|periton|digest/i],
  ['limbs', /bone|joint|muscl|skelet|\blimbs?\b|\b(?:arm|leg|hand|foot|hip|knee)s?\b|femur|tendon|cartilage|spine|vertebr/i],
];
export function bodyRegion(structure: string, system = ''): BodyRegion {
  return RULES.find(([, rule]) => rule.test(structure))?.[0] ?? RULES.find(([, rule]) => rule.test(system))?.[0] ?? 'whole';
}
