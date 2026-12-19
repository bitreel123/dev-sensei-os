import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { useSafeReducedMotion } from "./landing-motion";

const Scene = lazy(() => import("./landing-form-scene"));

class SceneBoundary extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  override componentDidCatch() { this.props.onError(); }
  override render() { return this.state.failed ? null : this.props.children; }
}

/** Illustration that assembles itself from particles, then settles into the still image. */
export function LandingFormArt({ url, alt, width, height, cover = false }: { url: string; alt: string; width: number; height: number; cover?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  const [active, setActive] = useState(false);
  const [ready, setReady] = useState(false);
  const [formed, setFormed] = useState(false);
  const [failed, setFailed] = useState(false);
  const reduced = !!useReducedMotion();
  const onReady = useCallback(() => setReady(true), []);
  const onFormed = useCallback(() => setFormed(true), []);
  const onError = useCallback(() => setFailed(true), []);
  useEffect(() => {
    setMounted(true);
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => setActive(entry?.isIntersecting ?? false), { threshold: 0.12 });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  // The still image only stands in when the 3D scene cannot run.
  const fallback = failed || reduced || !mounted;
  return <div ref={ref} className={cover ? "landing-form-art is-cover" : "landing-form-art"} style={{ aspectRatio: `${width} / ${height}` }} data-scene-ready={ready ? "true" : undefined} data-formed={formed || fallback ? "true" : undefined} data-static={fallback ? "true" : undefined}>
    <img src={url} alt={alt} loading="lazy" width={width} height={height} />
    {mounted && !failed && !reduced && <div className="landing-form-canvas"><SceneBoundary onError={onError}><Suspense fallback={null}><Scene url={url} active={active} reduced={reduced} cover={cover} onReady={onReady} onFormed={onFormed} /></Suspense></SceneBoundary></div>}
  </div>;
}

/** Words rise in one after another when the line scrolls into view. */
const tags = { h2: motion.h2, h3: motion.h3, p: motion.p };
export function FormWords({ text, as = "h3", className = "" }: { text: string; as?: "h2" | "h3" | "p"; className?: string }) {
  const reduced = useSafeReducedMotion();
  const Tag = tags[as];
  const words = text.split(" ");
  return <Tag className={className} aria-label={text} initial="hidden" whileInView="shown" viewport={{ once: true, amount: 0.5 }} variants={{ hidden: {}, shown: { transition: { staggerChildren: reduced ? 0 : 0.07 } } }}>{words.map((word, i) => <span key={i} className="form-word" aria-hidden="true"><motion.span variants={{ hidden: { y: "105%", opacity: 0 }, shown: { y: 0, opacity: 1, transition: { duration: reduced ? 0 : 0.65, ease: [0.2, 0.7, 0.2, 1] } } }}>{word}</motion.span>{i < words.length - 1 ? " " : ""}</span>)}</Tag>;
}

export function FormList({ items, className = "" }: { items: string[]; className?: string }) {
  const reduced = useSafeReducedMotion();
  return <ul className={className}>{items.map((item, i) => <motion.li key={item} initial={{ opacity: 0, x: -18 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, amount: 0.8 }} transition={reduced ? { duration: 0 } : { duration: 0.55, delay: 0.25 + i * 0.14 }}>{item}</motion.li>)}</ul>;
}
