import { applyScopeGuard, type AnalysisResult } from './publication-analysis';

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
