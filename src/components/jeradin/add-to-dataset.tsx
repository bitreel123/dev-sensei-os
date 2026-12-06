import { Link } from '@tanstack/react-router';
import { BookmarkPlus, Check, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useDatasetBasket } from '@/hooks/use-dataset-basket';
import type { EvidenceEntry } from '@/lib/health-evidence';

export function AddToDataset({ entry }: { entry: EvidenceEntry }) {
  const basket = useDatasetBasket();
  const saved = basket.papers.some(p => p.evidence_id === entry.id);
  if (!basket.loading && !basket.user) return <Button asChild variant="outline" size="sm"><Link to="/login"><BookmarkPlus />Sign in to save</Link></Button>;
  return <div className="flex flex-wrap items-center gap-2">
    <Button size="sm" variant="outline" disabled={basket.loading || basket.query.isPending || basket.save.isPending || saved} onClick={() => basket.save.mutate(entry)}>{basket.save.isPending ? <Loader2 className="animate-spin" /> : saved ? <Check /> : <BookmarkPlus />}{saved ? 'Saved to Dataset' : 'Add to Dataset'}</Button>
    {saved && <Button asChild size="sm" variant="ghost"><Link to="/datasets">View basket</Link></Button>}
    {(basket.save.error || basket.query.error) && <small role="alert">{basket.save.error?.message ?? basket.query.error?.message}</small>}
  </div>;
}