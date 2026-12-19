import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Quaternion, Vector3, type Group } from 'three';
import type { Molecule } from '@/lib/molecule';
import { ELEMENTS } from './molecule-elements';

const UP = new Vector3(0, 1, 0);

function Model({ molecule, spinning }: { molecule: Molecule; spinning: boolean }) {
  const group = useRef<Group>(null);
  useFrame((_, delta) => { if (spinning && group.current) group.current.rotation.y += delta * 0.5; });
  const bonds = useMemo(() => molecule.bonds.flatMap(bond => {
    const a = molecule.atoms[bond.a]; const b = molecule.atoms[bond.b];
    if (!a || !b) return [];
    const start = new Vector3(a.x, a.y, a.z); const end = new Vector3(b.x, b.y, b.z);
    const direction = end.clone().sub(start); const length = direction.length();
    if (!length) return [];
    return [{ position: start.clone().add(end).multiplyScalar(0.5), quaternion: new Quaternion().setFromUnitVectors(UP, direction.normalize()), length, order: bond.order }];
  }), [molecule]);
  return <group ref={group} rotation={[0.35, 0.4, 0]}>
    {molecule.atoms.map((atom, i) => <mesh key={i} position={[atom.x, atom.y, atom.z]}><sphereGeometry args={[atom.element === 1 ? 0.24 : 0.4, 20, 20]} /><meshStandardMaterial color={ELEMENTS[atom.element]?.[1] ?? '#b06fb0'} roughness={0.45} /></mesh>)}
    {bonds.map((bond, i) => <mesh key={i} position={bond.position} quaternion={bond.quaternion}><cylinderGeometry args={[bond.order > 1 ? 0.15 : 0.09, bond.order > 1 ? 0.15 : 0.09, bond.length, 10]} /><meshStandardMaterial color="#8a8a8a" roughness={0.6} /></mesh>)}
  </group>;
}

export default function MoleculeScene({ molecule, spinning }: { molecule: Molecule; spinning: boolean }) {
  const radius = Math.max(2, ...molecule.atoms.map(atom => Math.hypot(atom.x, atom.y, atom.z)));
  return <Canvas dpr={[1, 2]} camera={{ position: [0, 0, radius * 3], fov: 40, near: 0.1, far: radius * 10 }} frameloop={spinning ? 'always' : 'demand'} gl={{ alpha: true, antialias: true }}>
    <ambientLight intensity={1.5} /><directionalLight position={[4, 6, 8]} intensity={2.2} />
    <Model molecule={molecule} spinning={spinning} />
  </Canvas>;
}
