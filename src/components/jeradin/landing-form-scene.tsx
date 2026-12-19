import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { BufferAttribute, BufferGeometry, Color, ShaderMaterial } from "three";

const GRID = 250;
const vertexShader = `
attribute vec3 aStart;
attribute float aSeed;
attribute float aAlpha;
uniform float uProgress;
uniform float uTime;
uniform float uSize;
varying float vAlpha;
void main() {
  float t = clamp(uProgress * 1.7 - aSeed * 0.7, 0.0, 1.0);
  float ease = t * t * (3.0 - 2.0 * t);
  vec3 p = mix(aStart, position, ease);
  p.xy += (1.0 - ease) * vec2(sin(uTime + aSeed * 40.0), cos(uTime * 0.8 + aSeed * 30.0)) * 0.05;
  p.xy += ease * vec2(sin(uTime * 0.9 + aSeed * 50.0), cos(uTime * 0.7 + aSeed * 70.0)) * 0.003;
  vAlpha = aAlpha * (0.2 + 0.8 * ease);
  gl_PointSize = uSize;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;
const fragmentShader = `
uniform vec3 uColor;
uniform float uFade;
varying float vAlpha;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  if (dot(c, c) > 0.25) discard;
  gl_FragColor = vec4(uColor, vAlpha * uFade);
  #include <colorspace_fragment>
}`;

type Sample = { geometry: BufferGeometry; width: number; height: number };

// Turn the dark strokes of the illustration into particle targets.
function sampleImage(image: HTMLImageElement, limit: number): Sample | null {
  const scale = GRID / Math.max(image.naturalWidth, image.naturalHeight);
  const w = Math.max(1, Math.round(image.naturalWidth * scale));
  const h = Math.max(1, Math.round(image.naturalHeight * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return null;
  context.drawImage(image, 0, 0, w, h);
  const pixels = context.getImageData(0, 0, w, h).data;
  const found: number[] = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    const dark = 1 - ((pixels[i] ?? 255) + (pixels[i + 1] ?? 255) + (pixels[i + 2] ?? 255)) / 765;
    if (dark > 0.2 && Math.random() < dark * 1.15) found.push(x, y, dark);
  }
  const total = found.length / 3;
  if (!total) return null;
  const keep = Math.min(1, limit / total);
  const position: number[] = [], start: number[] = [], seed: number[] = [], alpha: number[] = [];
  const width = w / GRID, height = h / GRID;
  for (let n = 0; n < total; n++) {
    if (Math.random() > keep) continue;
    const x = found[n * 3] ?? 0, y = found[n * 3 + 1] ?? 0, dark = found[n * 3 + 2] ?? 0;
    position.push((x / w - 0.5) * width, (0.5 - y / h) * height, 0);
    const angle = Math.random() * Math.PI * 2, radius = 0.35 + Math.random() * 0.75;
    start.push(Math.cos(angle) * radius, Math.sin(angle) * radius, 0);
    seed.push(Math.random()); alpha.push(Math.min(1, 0.35 + dark));
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute("aStart", new BufferAttribute(new Float32Array(start), 3));
  geometry.setAttribute("aSeed", new BufferAttribute(new Float32Array(seed), 1));
  geometry.setAttribute("aAlpha", new BufferAttribute(new Float32Array(alpha), 1));
  return { geometry, width, height };
}

type Props = { url: string; active: boolean; reduced: boolean; onReady: () => void; onFormed: () => void };

function Particles({ url, active, reduced, onReady, onFormed }: Props) {
  const { viewport, size, gl, invalidate } = useThree();
  const [sample, setSample] = useState<Sample | null>(null);
  const progress = useRef(0);
  const formed = useRef(false);
  const material = useMemo(() => new ShaderMaterial({
    vertexShader, fragmentShader, transparent: true, depthTest: false,
    uniforms: { uProgress: { value: 0 }, uTime: { value: 0 }, uSize: { value: 2 }, uFade: { value: 1 }, uColor: { value: new Color() } },
  }), []);
  useEffect(() => {
    let cancelled = false;
    const image = new Image();
    image.onload = () => {
      if (cancelled) return;
      const next = sampleImage(image, window.innerWidth < 760 ? 9000 : 16000);
      if (next) { setSample(next); onReady(); }
    };
    image.src = url;
    return () => { cancelled = true; };
  }, [url, onReady]);
  useEffect(() => () => { sample?.geometry.dispose(); }, [sample]);
  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => {
    const probe = document.createElement("canvas").getContext("2d");
    if (probe) {
      // Resolve the semantic ink colour through the browser, including OKLCH.
      probe.fillStyle = getComputedStyle(gl.domElement).color;
      probe.fillRect(0, 0, 1, 1);
      const [r = 0, g = 0, b = 0] = probe.getImageData(0, 0, 1, 1).data;
      material.uniforms["uColor"]?.value.setRGB(r / 255, g / 255, b / 255);
    }
  }, [gl, material]);
  // The canvas overhangs its frame by 8% a side so gathering particles are not clipped.
  const fit = sample ? Math.min(viewport.width / sample.width, viewport.height / sample.height) / 1.16 : 1;
  useEffect(() => {
    const longSide = fit * (size.width / viewport.width);
    if (material.uniforms["uSize"]) material.uniforms["uSize"].value = Math.max(1.4, (longSide / GRID) * 1.25) * gl.getPixelRatio();
    invalidate();
  }, [fit, size, viewport, gl, material, invalidate]);
  useFrame((_, delta) => {
    if (!sample) return;
    const step = Math.min(delta, 0.25);
    const u = material.uniforms;
    if (reduced) progress.current = 1;
    else if (active) { progress.current = Math.min(1, progress.current + step / 3.4); if (u["uTime"]) u["uTime"].value += step; }
    if (u["uProgress"]) u["uProgress"].value = progress.current;
    if (progress.current >= 1) {
      if (!formed.current) { formed.current = true; onFormed(); }
      // The crisp illustration takes over; particles stay as a faint shimmer.
      if (u["uFade"]) u["uFade"].value = Math.max(0.3, u["uFade"].value - step * 0.5);
    }
  });
  if (!sample) return null;
  return <points geometry={sample.geometry} material={material} scale={[fit, fit, 1]} frustumCulled={false} />;
}

export default function LandingFormScene(props: Props) {
  return <Canvas aria-hidden="true" flat dpr={[1, 1.5]} frameloop={props.active || props.reduced ? "always" : "demand"} orthographic camera={{ position: [0, 0, 5], zoom: 100 }} gl={{ alpha: true, antialias: false }}>
    <Particles {...props} />
  </Canvas>;
}
