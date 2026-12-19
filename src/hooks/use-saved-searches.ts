import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './use-auth';

export function useSavedSearches() {
  const auth = useAuth();
  const client = useQueryClient();
  const key = ['saved-searches', auth.user?.id];
  const query = useQuery({ queryKey: key, enabled: !!auth.user, queryFn: async () => {
    const { data, error } = await supabase.from('saved_searches').select('id, query').order('created_at', { ascending: false }).limit(50);
    if (error) throw new Error('Your saved searches could not be loaded.');
    return data;
  } });
  const save = useMutation({ mutationFn: async (text: string) => {
    if (!auth.user) throw new Error('Sign in to save searches.');
    const { error } = await supabase.from('saved_searches').upsert({ user_id: auth.user.id, query: text.trim().slice(0, 200) }, { onConflict: 'user_id,query', ignoreDuplicates: true });
    if (error) throw new Error('This search could not be saved. Please try again.');
  }, onSuccess: () => client.invalidateQueries({ queryKey: key }) });
  const remove = useMutation({ mutationFn: async (id: string) => {
    const { error } = await supabase.from('saved_searches').delete().eq('id', id);
    if (error) throw new Error('This search could not be removed. Please try again.');
  }, onSuccess: () => client.invalidateQueries({ queryKey: key }) });
  return { ...auth, items: auth.user ? query.data ?? [] : [], save, remove };
}
