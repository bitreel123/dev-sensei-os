// Educational small-molecule structures, matched by name from a public chemistry reference.
export type Molecule = { cid: number; name: string; dimension: 2 | 3; atoms: { element: number; x: number; y: number; z: number }[]; bonds: { a: number; b: number; order: number }[] };
const NOT_A_COMPOUND = /\b(?:placebo|vaccin\w*|therap\w*|treatment|standard|usual|care|surgery|surgical|radiotherapy|chemotherapy|antibiotics?|regimen|combination|control|intervention|inhibitors?|agonists?|antibod\w*|cells?|diet|exercise)\b/i;
/** Reduces a reported intervention to one plain compound name, or null when it is not a single named compound. */
export function moleculeName(raw: string): string | null {
  const first = raw.replace(/\([^)]*\)/g, ' ').split(/\s+(?:plus|and|with|versus|vs\.?)\s+|[+/,;]/i)[0] ?? '';
  const name = first.replace(/\b\d+(?:\.\d+)?\s?(?:mg|mcg|μg|g|ml|iu|%)\b.*$/i, '').replace(/\s+/g, ' ').trim();
  if (!/^[A-Za-z][A-Za-z0-9 '-]{2,59}$/.test(name) || name.split(' ').length > 3 || NOT_A_COMPOUND.test(name)) return null;
  return name;
}
const numbers = (v: unknown): number[] => Array.isArray(v) ? v.filter((n): n is number => typeof n === 'number') : [];
export function parseCompound(json: unknown, name: string, dimension: 2 | 3, maxAtoms = 400): Molecule | null {
  const compound = (json as { PC_Compounds?: Record<string, unknown>[] } | null)?.PC_Compounds?.[0];
  if (!compound) return null;
  const atoms = compound['atoms'] as Record<string, unknown> | undefined;
  const bonds = compound['bonds'] as Record<string, unknown> | undefined;
  const coords = (compound['coords'] as Record<string, unknown>[] | undefined)?.[0];
  const conformer = (coords?.['conformers'] as Record<string, unknown>[] | undefined)?.[0];
  const cid = (compound['id'] as { id?: { cid?: number } } | undefined)?.id?.cid;
  const aid = numbers(atoms?.['aid']); const element = numbers(atoms?.['element']);
  const caid = numbers(coords?.['aid']); const x = numbers(conformer?.['x']); const y = numbers(conformer?.['y']); const z = numbers(conformer?.['z']);
  if (typeof cid !== 'number' || !aid.length || aid.length > maxAtoms || element.length !== aid.length || x.length !== caid.length || y.length !== caid.length) return null;
  const position = new Map(caid.map((id, i) => [id, { x: x[i] ?? 0, y: y[i] ?? 0, z: z[i] ?? 0 }]));
  const index = new Map(aid.map((id, i) => [id, i]));
  const placed = aid.map((id, i) => ({ element: element[i] ?? 6, ...(position.get(id) ?? { x: 0, y: 0, z: 0 }) }));
  const mean = (key: 'x' | 'y' | 'z') => placed.reduce((sum, atom) => sum + atom[key], 0) / placed.length;
  const center = { x: mean('x'), y: mean('y'), z: mean('z') };
  const a1 = numbers(bonds?.['aid1']); const a2 = numbers(bonds?.['aid2']); const order = numbers(bonds?.['order']);
  return {
    cid, name, dimension,
    atoms: placed.map(atom => ({ element: atom.element, x: atom.x - center.x, y: atom.y - center.y, z: atom.z - center.z })),
    bonds: a1.flatMap((id, i) => { const a = index.get(id); const b = index.get(a2[i] ?? -1); return a === undefined || b === undefined ? [] : [{ a, b, order: order[i] ?? 1 }]; }),
  };
}
