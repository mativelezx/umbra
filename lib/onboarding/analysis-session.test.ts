// @vitest-environment node
import { beforeEach, expect, it, vi } from 'vitest';
import { buildFallbackOpenTextQuestion } from '@/lib/prompts/onboarding-conductor';

const fake = vi.hoisted(() => ({ infer: vi.fn(), scope:vi.fn(), charge:vi.fn(), session:vi.fn(), compose:vi.fn() }));
vi.mock('@/lib/supabase/edge', () => ({
  createEdgeClient: () => ({
    auth:{ getUser:async () => ({ data:{ user:{ id:'owner' } } }) },
    from: (table:string) => {
      const query = { select:() => query, limit:() => query,
        eq:(key:string,value:string) => { fake.scope(table,key,value); return query; },
        maybeSingle: async () => table === 'consent_records' ? { data:{id:'consent'} } : fake.session(),
      };
      return query;
    },
  }),
  createEdgeServiceClient: () => ({ rpc:fake.charge }),
}));
vi.mock('@/lib/claude/client', () => ({ getModelId:() => 'unused', claudeText:fake.compose }));
vi.mock('@/lib/ml-client', () => ({ inferBigFive:fake.infer, MlApiError:class extends Error {}, MlApiUnavailableError:class extends Error {} }));
import { POST } from '@/app/api/analyze/route';

const sessionId = '00000000-0000-4000-8000-000000000002';
const question = buildFallbackOpenTextQuestion(0, []);
const text = 'Reservé una tarde para ir a ver una obra de teatro.';
const completed = { status:'completed', turns:[{ question, answer:{ type:'open_text', questionId:question.id, text }, signals:[], insights:[] }], flags:{ seeded:true, seedText:'Texto importado de otra herramienta.' } };
const run = () => POST(new Request('http://localhost/api/analyze', { method:'POST',
  headers:{ 'content-type':'application/json' },
  body:JSON.stringify({ sessionId, mode:'dynamic', texts:['Texto arbitrario enviado por el cliente'] }),
}));
beforeEach(() => vi.clearAllMocks());

it.each([
  [null, 409], [{ ...completed, status:'in_progress' }, 409], [{ ...completed, turns:[] }, 409],
  [{ ...completed, turns:[{ question, answer:null }] }, 409],
] as const)('does not charge or call a provider without a complete owned session %#', async (data,status) => {
  fake.session.mockResolvedValue({ data, error:null });
  expect((await run()).status).toBe(status);
  expect(fake.scope).toHaveBeenCalledWith('onboarding_sessions','user_id','owner');
  expect(fake.scope).toHaveBeenCalledWith('onboarding_sessions','id',sessionId);
  expect(fake.infer).not.toHaveBeenCalled();
  expect(fake.charge).not.toHaveBeenCalled();
  expect(fake.compose).not.toHaveBeenCalled();
});

it('sends only the open words from the completed stored session to ML', async () => {
  fake.session.mockResolvedValue({ data:completed, error:null });
  fake.infer.mockResolvedValue({ modelVersion:'ridge_v1' });
  fake.charge.mockResolvedValue({ data:[{ allowed:false }], error:null });
  expect((await run()).status).toBe(429);
  expect(fake.infer).toHaveBeenCalledExactlyOnceWith(text);
  expect(fake.compose).not.toHaveBeenCalled();
});
