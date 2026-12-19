import { Component, lazy, Suspense, useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Atom, Loader2, Pause, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getMolecule } from '@/lib/molecule.functions';
import { moleculeName } from '@/lib/molecule';
import { ELEMENTS } from './molecule-elements';

const Scene = lazy(() => import('./molecule-scene'));
class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  override render() { return this.state.failed ? <p className="pub-empty">The 3D view could not start on this device.</p> : this.props.children; }
}

/** Opens a rotating reference model of a named compound. The structure is a reference, not data from the publication. */
export function MoleculeViewer({ name }: { name: string }) {
  const compound = moleculeName(name);
  const run = useServerFn(getMolecule);
  const [open, setOpen] = useState(false);
  const [spinning, setSpinning] = useState(true);
  const query = useQuery({ queryKey: ['molecule', compound], queryFn: () => run({ data: { name: compound ?? '' } }), enabled: open && !!compound, staleTime: Infinity, retry: false });
  if (!compound) return null;
  const molecule = query.data?.molecule;
  const present = molecule ? [...new Set(molecule.atoms.map(atom => atom.element))].filter(element => ELEMENTS[element]) : [];
  const show = () => { setSpinning(!matchMedia('(prefers-reduced-motion: reduce)').matches); setOpen(true); };
  return <div className="pub-molecule">
    {!open ? <Button variant="outline" size="sm" onClick={show}><Atom />View 3D structure of {compound}</Button>
      : query.isPending ? <p role="status" className="je-loading"><Loader2 className="animate-spin" />Finding the structure of {compound}…</p>
      : !molecule ? <p className="pub-empty">{query.data?.unavailable || query.isError ? 'The structure reference could not be reached. Please try again later.' : `No small-molecule structure is available for ${compound}. Large biological medicines such as peptides and antibodies are not shown.`}</p>
      : <figure aria-label={`${molecule.dimension === 3 ? '3D' : 'Flat'} structure of ${compound}`} data-testid="molecule-figure">
        <div className="pub-molecule-stage"><Boundary><Suspense fallback={<p role="status" className="je-loading"><Loader2 className="animate-spin" />Drawing the model…</p>}><Scene molecule={molecule} spinning={spinning} /></Suspense></Boundary></div>
        <div className="pub-molecule-bar"><Button variant="ghost" size="sm" onClick={() => setSpinning(v => !v)}>{spinning ? <Pause /> : <Play />}{spinning ? 'Pause rotation' : 'Rotate'}</Button><ul aria-label="Element colours">{present.map(element => <li key={element}><i style={{ background: ELEMENTS[element]?.[1] }} />{ELEMENTS[element]?.[0]}</li>)}</ul></div>
        <figcaption>{compound} · {molecule.atoms.length} atoms{molecule.dimension === 2 ? ' · flat diagram, no 3D shape on record' : ''}. Reference structure from <a href={`https://pubchem.ncbi.nlm.nih.gov/compound/${molecule.cid}`} target="_blank" rel="noreferrer">PubChem (CID {molecule.cid})</a>, matched by name. Educational model, not a result of this publication.</figcaption>
      </figure>}
  </div>;
}
