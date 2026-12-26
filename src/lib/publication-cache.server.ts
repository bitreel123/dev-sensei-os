import { applyScopeGuard, trainingGate, type AnalysisResult } from './publication-analysis';

// Finished, quote-grounded analyses are stored once per publication so later visits skip regeneration.
export async function readCachedAnalysis(id: string): Promise<AnalysisResult | null> {
  try {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { data, error } = await supabaseAdmin.from('publication_analyses').select('result').eq('evidence_id', id).maybeSingle();
    if (error) console.error('analysis cache read failed', error.message);
    // Older saved analyses pass through the same clinical-scope guard as fresh ones.
    return data?.result ? applyScopeGuard(data.result as unknown as AnalysisResult) : null;
  } catch (error) { console.error('analysis cache read failed', error); return null; }
}

export async function writeCachedAnalysis(id: string, result: AnalysisResult): Promise<void> {
  if (!result.analysis || result.error) return;
  try {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { error } = await supabaseAdmin.from('publication_analyses').upsert({ evidence_id: id, result: JSON.parse(JSON.stringify(result)), generated_at: result.generated_at, updated_at: new Date().toISOString() });
    if (error) console.error('analysis cache write failed', error.message);
  } catch (error) { console.error('analysis cache write failed', error); }
}

// Listing badge and filter: the training-gate outcome of saved analyses, after the same scope guard as the report page.
export async function readDatasetStatuses(ids: string[]): Promise<Map<string, 'verified' | 'excluded'>> {
  const statuses = new Map<string, 'verified' | 'excluded'>();
  if (!ids.length) return statuses;
  try {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    for (let i = 0; i < ids.length; i += 80) {
      const { data, error } = await supabaseAdmin.from('publication_analyses').select('evidence_id,result').in('evidence_id', ids.slice(i, i + 80));
      if (error) { console.error('dataset status read failed', error.message); continue; }
      for (const row of data ?? []) {
        const gate = row.result ? trainingGate(applyScopeGuard(row.result as unknown as AnalysisResult)) : null;
        if (gate) statuses.set(row.evidence_id, gate.suitable ? 'verified' : 'excluded');
      }
    }
  } catch (error) { console.error('dataset status read failed', error); }
  return statuses;
}
