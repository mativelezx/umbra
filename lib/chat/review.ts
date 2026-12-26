import { getModelId } from '@/lib/claude/client';
import { costUsdCents } from '@/lib/claude/pricing';
import { RateLimitError } from '@/lib/errors';
import type { createEdgeServiceClient } from '@/lib/supabase/edge';
import { runSafetyPipeline, type PipelineInput } from './pipeline';

// Reserve a conservative per-user allowance before the extra classifier call.
// This is a usage limit, not an exact invoice or a global spending cap.
export async function reviewInput(service: ReturnType<typeof createEdgeServiceClient>, userId: string, input: Omit<PipelineInput, 'sampleRate'>) {
  const chars = input.message.length + (input.priorAssistantTurn?.length ?? 0);
  const tokens = 800 + Math.ceil(chars / 3);
  const { data, error } = await service.rpc('charge_rate_limit', {
    p_user_id: userId, p_day: new Date().toISOString().slice(0, 10),
    p_est_input: tokens, p_est_output: 300,
    p_est_cost_cents: costUsdCents(getModelId(), tokens, 300),
    p_daily_token_cap: Number(process.env.DAILY_TOKEN_CAP ?? 15000),
    p_daily_cost_cap_cents: Number(process.env.DAILY_COST_CAP_CENTS ?? 200),
  });
  // The database not answering is not the person running out of allowance. Neither goes on.
  if (error) throw new Error('storage_unavailable');
  if (!(Array.isArray(data) ? data[0] : data)?.allowed) throw new RateLimitError(86400);
  return runSafetyPipeline({ ...input, sampleRate: 1 });
}
