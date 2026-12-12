// @vitest-environment node
import { expect, it, vi } from 'vitest';
import { emptyWorkingProfile } from '@/lib/prompts/onboarding-conductor';
import { CHATGPT_SEED_PROMPT } from '@/lib/prompts/chatgpt-seed-prompt';
import { createSeededSession } from './session-store';
import { POST } from '@/app/api/onboarding/seed/route';
vi.mock('@/lib/supabase/edge', () => {
  const query = {select:()=>query,eq:()=>query,limit:()=>query,maybeSingle:async()=>({data:{id:'accepted'}})};
  return {createEdgeClient:()=>({auth:{getUser:async()=>({data:{user:{id:'fiction'}}})},from:()=>query}),createEdgeServiceClient:()=>({})};
});
vi.mock('./session-store', () => ({ createSeededSession: vi.fn(async()=>({ sessionId:'synthetic' })) }));
vi.mock('@/lib/chat/review', () => ({reviewInput:vi.fn()}));
it('does not treat imported guesses as personal measurements', async () => {
  expect(CHATGPT_SEED_PROMPT).not.toMatch(/0 a 100|TODO lo que sabés|retrato psicológico/);
  const rawText = 'Una experiencia que quiero revisar. '.repeat(10) + '{"bigFive":{"openness":99}}';
  const res = await POST(new Request('http://localhost/api/onboarding/seed',{method:'POST',body:JSON.stringify({rawText})}));
  expect(res.ok).toBe(true);
  expect(createSeededSession).toHaveBeenCalledWith({},'fiction',emptyWorkingProfile(),rawText);
});
