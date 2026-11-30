import { useState } from 'react';
import virus from '@/assets/dataset-virus.png.asset.json';
import cancer from '@/assets/dataset-cancer.png.asset.json';
import brain from '@/assets/dataset-brain.png.asset.json';
import general from '@/assets/dataset-banner.png.asset.json';
import type { EvidenceEntry } from '@/lib/health-evidence';
import { topicPhotos } from './topic-photos';

function hash(v: string) { let h = 0; for (const c of v) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); }

export function evidenceTopic(entry: { title: string; summary?: string | null }) {
  const text = `${entry.title} ${entry.summary ?? ''}`;
  if (/cancer|tumou?r|oncolog/i.test(text)) return 'Oncology';
  if (/brain|neuro|alzheimer|dementia/i.test(text)) return 'Neuroscience';
  if (/gene|genom|dna|rna/i.test(text)) return 'Genomics';
  if (/virus|infect|malaria|dengue|tuberculo|bacter|parasite|outbreak/i.test(text)) return 'Infectious disease';
  return 'Public health';
}
export function EvidenceVisual({ entry, image = entry.featured_image, className = '', index, showCredit = true }: { entry: EvidenceEntry; image?: string | null; className?: string; index?: number; showCredit?: boolean }) {
  const [failed, setFailed] = useState(false);
  const topic = evidenceTopic(entry);
  const pool = topicPhotos[topic] ?? [];
  const photo = pool.length ? pool[(index ?? hash(entry.id)) % pool.length] : undefined;
  const fallback = photo ?? (topic === 'Oncology' ? cancer : topic === 'Neuroscience' ? brain : topic === 'Infectious disease' ? virus : general);
  const original = image && !failed;
  return <div className={`je-visual ${className} ${original ? 'is-publisher-image' : ''}`}><img src={original ? image : fallback.url} alt={original ? `Figure from ${entry.title}` : `${topic} photograph`} onError={() => setFailed(true)} loading="lazy" />{showCredit && <span>{original ? 'Article figure' : photo ? photo.credit : 'Topic illustration'}</span>}</div>;
}
export function topicPhoto(id: string, title: string, index?: number) {
  const pool = topicPhotos[evidenceTopic({ title })] ?? topicPhotos['Public health'] ?? [];
  return pool[(index ?? hash(id)) % pool.length];
}
