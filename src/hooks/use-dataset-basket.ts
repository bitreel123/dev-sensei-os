import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './use-auth';
import type { EvidenceEntry } from '@/lib/health-evidence';

export function useDatasetBasket() {
  const auth = useAuth();
  const client = useQueryClient();
  const key = ['dataset-basket', auth.user?.id];
  const query = useQuery({ queryKey: key, enabled: !!auth.user, queryFn: async () => {
    if (!auth.user) return [];
    const { data, error } = await supabase.from('dataset_papers').select('*').eq('user_id', auth.user.id).order('saved_at', { ascending: false });
    if (error) throw new Error('Your saved papers could not be loaded.');
    return data;
  } });
  const save = useMutation({ mutationFn: async (entry: EvidenceEntry) => {
    if (!auth.user) throw new Error('Sign in to save papers.');
    const { error } = await supabase.from('dataset_papers').upsert({ user_id: auth.user.id, evidence_id: entry.id, title: entry.title, source: entry.source, doi: entry.doi }, { onConflict: 'user_id,evidence_id', ignoreDuplicates: true });
    if (error) throw new Error('This paper could not be saved. Please try again.');
  }, onSuccess: () => client.invalidateQueries({ queryKey: key }) });
  const remove = useMutation({ mutationFn: async (id: string) => {
    if (!auth.user) throw new Error('Sign in to manage saved papers.');
    const { error } = await supabase.from('dataset_papers').delete().eq('user_id', auth.user.id).eq('evidence_id', id);
    if (error) throw new Error('This paper could not be removed. Please try again.');
  }, onSuccess: () => client.invalidateQueries({ queryKey: key }) });
  return { ...auth, query, papers: auth.user ? query.data ?? [] : [], save, remove };
}