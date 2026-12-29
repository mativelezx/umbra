// @vitest-environment node
import { beforeEach, expect, it, vi } from 'vitest';
import { episodes, exampleReport, exampleTurns } from '@/lib/demo/context-case';
import { portraitSample, firstWriting, lastWriting } from '@/lib/onboarding/portrait-fixture.test-helpers';
import { relatedQuestions } from './portrait-links';
import { analysisSources } from '@/lib/onboarding/serialize';
import { createReflection } from './reflection';
import { createSelfReport } from '@/lib/assessment/bfi2s';
import { contextForOwner } from './context';

type Row = Record<string, unknown>;
const db = vi.hoisted(() => ({
  user: 'owner' as string | null, rows: {} as Record<string, Row[]>, concurrent: false,
  review: vi.fn(), generate: vi.fn(), infer: vi.fn(), compose: vi.fn(), onWrite: vi.fn(), onRead: vi.fn(), rpc: vi.fn(),
}));
vi.mock('@/lib/claude/client', () => ({ getModelId: () => 'example-model', claudeStream: db.generate, claudeText: db.compose }));
vi.mock('@/lib/ml-client', () => ({ inferBigFive: db.infer, MlApiError: class extends Error {}, MlApiUnavailableError: class extends Error {} }));
vi.mock('@/lib/chat/review', () => ({ reviewInput: db.review }));
vi.mock('@/lib/claude/pricing', () => ({ costUsdCents: () => 1 }));
vi.mock('@/lib/supabase/edge', () => {
  function client(privileged: boolean) {
    return {
      auth: { getUser: async () => ({ data: { user: db.user ? { id: db.user } : null } }) },
      rpc: db.rpc,
      from(table: string) {
        let verb = 'read', value: Row = {}, first = false, take = Infinity;
        const filters: [string, unknown][] = [];
        let after: string | null = null;
        const q = {
          select() { return q; }, eq(k: string, v: unknown) { filters.push([k, v]); return q; },
          gte(_k: string, v: string) { after = v; return q; },
          order() { return q; }, limit(n: number) { take = n; return q; },
          maybeSingle() { first = true; return q; }, single() { first = true; return q; },
          insert(v: Row) { value = v; verb = 'insert'; return q; },
          upsert(v: Row) { value = v; verb = 'upsert'; return q; },
          update(v: Row) { value = v; verb = 'update'; return q; },
          then(resolve: (response: unknown) => unknown) {
            const rows = db.rows[table] ?? (db.rows[table] = []);
            let selected = rows.filter(row => filters.every(([k, v]) => row[k] === v) &&
              (!after || Date.parse(String(row.created_at)) >= Date.parse(after))).slice().reverse().slice(0, take);
            if (verb === 'read') db.onRead({ table, privileged, filters, after });
            else {
              db.onWrite({ table, privileged, verb, value, filters });
              if (verb === 'update') {
                if (db.concurrent && table === 'psychological_profiles') selected = [];
                selected.forEach(row => Object.assign(row, value));
              } else {
                const row = { id: table === 'conversations' ? 'a83952de-7d00-47eb-8ced-f6ca36fc0875'
                  : table === 'psychological_profiles' ? profileId : 'synthetic',
                  created_at: new Date().toISOString(), ...value };
                selected = [row];
                rows.push(row);
              }
            }
            return Promise.resolve(resolve({ data: first ? selected[0] ?? null : selected, error: null }));
          },
        };
        return q;
      },
    };
  }
  return { createEdgeClient: () => client(false), createEdgeServiceClient: () => client(true) };
});

import { POST as analyze } from '@/app/api/analyze/route';
import { POST as saveReport } from '@/app/api/self-report/route';
import { POST as review } from '@/app/api/reflection/route';
import { POST as chat } from '@/app/api/chat/route';

const profileId = '07a0a369-6cce-4612-8bf8-d326312a4877';
const sessionId = '49da5906-4f3e-4a01-8c15-d427fe25312c';
const at = '2026-12-01T00:00:00.000Z';
const conversation = 'a83952de-7d00-47eb-8ced-f6ca36fc0875';
const turns = exampleTurns(['1', 'action', '75', 'roles']);
const texts = analysisSources({ turns, status: 'completed', flags: {} })!.texts;
const reflection = createReflection(turns, texts, null)!;
const report = createSelfReport(Array(30).fill(3), at);
const mark = { profileId, updatedAt: at, review: 'dismissed' };
const message = '¿Cómo podría comprobarlo?';
const reply = 'Podrías preguntar quién da por terminada la revisión antes de volver a abrir el archivo.';
const request = (path: string, body: Row, origin = 'https://example.org') => new Request('https://example.org/api/' + path, {
  method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json', origin },
});
const current = () => db.rows.psychological_profiles[0];
function simulated(text: string, lateUpdate = false) {
  db.generate.mockImplementationOnce(async function* () {
    yield { type: 'text', text: text.slice(0, 12) };
    if (lateUpdate) current().updated_at = new Date().toISOString();
    yield { type: 'text', text: text.slice(12) };
    yield { type: 'done', inputTokens: 12, outputTokens: 21 };
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  db.generate.mockReset();
  db.rpc.mockReset();
  db.rpc.mockResolvedValue({ data: [{ allowed: true }] });
  db.user = 'owner';
  db.concurrent = false;
  db.rows = {
    consent_records: [{ user_id: 'owner', id: 'consent' }, { user_id: 'stranger', id: 'other-consent' }],
    profiles: [{ id: 'owner', research_opt_in: false }],
    psychological_profiles: [{
      id: profileId, version: 1, user_id: 'owner', updated_at: at, created_at: at,
      input_texts: texts, archetype: 'sage', analysis_raw: { selfReport: report, reasoning: 'Private', reflection,
        ml: { modelVersion: 'ridge_v1', inputSource: 'user_open_answers' } },
    }],
    conversations: [{ id: conversation, user_id: 'owner', last_activity_at: new Date().toISOString() }],
    messages: [{ id: 'first', role: 'assistant', content: 'Idea anterior que decidiste dejar afuera.',
      conversation_id: conversation, created_at: '2026-12-02T00:00:00.000Z' }],
    onboarding_sessions: [{ id: sessionId, user_id: 'owner', status: 'completed', turns, flags: {} }],
  };
});

it('generates using the completed interview only and strips forged review state and questionnaire', async () => {
  db.rows.psychological_profiles = [];
  db.infer.mockResolvedValue({ modelVersion: 'ridge_v1', bigFive: {
    openness: 76, extraversion: 52, conscientiousness: 68, agreeableness: 58, neuroticism: 41,
  } });
  db.compose.mockResolvedValue({ text: JSON.stringify({
    jungFunctions: {}, archetype: 'sage', archetypeSecondary: '', confidence: 10, reasoning: 'Lectura simbólica',
    selfReport: report, fake: 'not allowed', reflection: { ...reflection, review: 'explore' },
  }), inputTokens: 12, outputTokens: 32 });
  const response = await analyze(request('analyze', { mode: 'dynamic', sessionId, texts: ['untrusted'] }));
  expect(response.status).toBe(200);
  expect(db.infer).toHaveBeenCalledWith(episodes[1].text);
  const prompt = db.compose.mock.calls[0][0].prompt;
  expect(prompt).toContain('diapositivas');
  expect(prompt).not.toContain('untrusted');
  expect(current().analysis_raw).toMatchObject({ reflection: { kind: 'comparison', review: 'unreviewed', sources: ['R2', 'R4'] } });
  expect(current().analysis_raw).not.toHaveProperty('selfReport');
  expect(current().analysis_raw).not.toHaveProperty('fake');
  expect(db.rows.research_dataset).toBeUndefined();
  expect(await response.text()).not.toContain('Lectura simbólica');
});

it('carries a supported proposal from analysis through the independent questionnaire, review and a cited chat turn', async () => {
  db.rows.psychological_profiles = [];
  db.infer.mockResolvedValueOnce({ modelVersion: 'ridge_v1', bigFive: {
    openness: 76, extraversion: 52, conscientiousness: 68, agreeableness: 58, neuroticism: 41,
  } });
  const proposed = {
    idea: 'Tal vez delegaste la preparación y conservaste la revisión del conjunto.',
    alternative: 'Quizás el equipo había pedido una segunda mirada de todas las personas.',
    question: '¿A quién le tocaba dar por terminado el trabajo?',
    trial: 'Acordá quién da el visto bueno y fijate si volvés a revisar antes del aviso.',
    evidence: [{ id: 'R1', fragment: 'volví a abrir el archivo' }, { id: 'R2', fragment: 'Actué distinto y el resultado fue parecido' }],
  };
  db.compose.mockResolvedValueOnce({ text: JSON.stringify({
    jungFunctions: {}, archetype: 'sage', archetypeSecondary: '', confidence: 10, reasoning: 'Lectura simbólica',
    reflection: proposed,
  }), inputTokens: 100, outputTokens: 82 });
  const analyzed = await analyze(request('analyze', { mode: 'dynamic', sessionId }));
  expect(analyzed.status).toBe(200);
  expect(analyzed.headers.get('server-timing')).toMatch(/^model;dur=\d+, claude;dur=\d+$/);
  expect((await analyzed.json()).data.profileId).toEqual(profileId);
  expect(current().analysis_raw).toMatchObject({ reflection: { kind: 'model', review: 'unreviewed', sources: ['R1', 'R2'] } });
  expect((await saveReport(request('self-report', {
    profileId, instrument: exampleReport.instrument, answers: exampleReport.answers, accepted: true,
  }))).status).toBe(200);
  expect((await review(request('reflection', { profileId, updatedAt: current().updated_at, review: 'explore' }))).status).toBe(200);
  const version = current().updated_at;
  const owner = contextForOwner({ ...current(), id: profileId, updated_at: String(version) });
  expect(owner.reflection?.review).toEqual('explore');
  expect(owner.sources.map(record => record.id)).toEqual(['R1', 'R2', 'R3', 'R4', 'BFI']);
  const advice = 'En tus respuestas al cuestionario aparece la organización. Si te sirve, anotá quién da el visto bueno. ¿Ya habían acordado revisar todo en equipo?';
  simulated(JSON.stringify({ reply: advice, basis: 'reflection', sources: ['R1', 'R2', 'BFI'] }));
  const chatTurn = await chat(request('chat', { conversationId: conversation, message, profileVersion: version }));
  const output = await chatTurn.text();
  expect(output).toContain('"type":"done"');
  expect(output).toContain('R1, R2, BFI');
  const generated = db.generate.mock.calls[0][0].system;
  expect(generated).toContain(proposed.idea);
  expect(generated).toContain(proposed.alternative);
  expect(generated).toContain('Responsabilidad: 4.00/5');
  expect(generated).not.toMatch(/68\/100|0\.68\b/);
  expect(db.rows.messages.at(-1)?.content).toContain(advice);
  expect((await review(request('reflection', { ...mark, updatedAt: version }))).status).toBe(200);
  expect((await chat(request('chat', { message, profileVersion: version }))).status).toBe(409);
  expect(db.generate).toHaveBeenCalledTimes(1);
});

it('withdraws the interview and old assistant messages, keeps the questionnaire and allows reversal', async () => {
  const response = await review(request('reflection', mark));
  expect(response.status).toBe(200);
  const version = (await response.json()).data.updatedAt;
  expect(version).not.toEqual(at);
  expect(db.onWrite).toHaveBeenCalledWith(expect.objectContaining({
    table: 'psychological_profiles', privileged: false, filters: expect.arrayContaining([['user_id','owner'], ['updated_at', at], ['id', profileId]]),
  }));
  expect(current().analysis_raw).toMatchObject({ selfReport: report, reflection: { review: 'dismissed' } });
  simulated(JSON.stringify({ reply: '¿Qué te gustaría elegir hoy?', basis: 'message', sources: [] }));
  const result = await chat(request('chat', { conversationId: conversation, message, profileVersion: version }));
  expect(await result.text()).toContain('"type":"done"');
  expect(db.generate.mock.calls[0][0].system).toContain('3.00/5');
  expect(db.generate.mock.calls[0][0].system).not.toMatch(/diapositivas|repartir el trabajo/);
  expect(db.generate.mock.calls[0][0].prompt).not.toContain('Idea anterior');
  expect(db.review.mock.calls[0][2].priorAssistantTurn).toBeUndefined();
  expect((await review(request('reflection', mark))).status).toBe(409);
  expect((await review(request('reflection', { ...mark, updatedAt: version, review: 'unreviewed' }))).status).toBe(200);
  expect(contextForOwner({ ...current(), id: profileId, updated_at: version }).sources).toHaveLength(5);
});
it.each([
  { condition: 'identity', status: 401 }, { condition: 'owner', status: 404 },
  { condition: 'consent', status: 403 }, { condition: 'concurrent', status: 409 },
  { condition: 'origin', status: 403 }, { condition: 'forged', status: 400 },
  { condition: 'missing', status: 409 },
])('blocks a failed $condition check', async ({ condition, status }) => {
  if (condition === 'identity') db.user = null;
  if (condition === 'owner') db.user = 'stranger';
  if (condition === 'consent') db.rows.consent_records = [];
  if (condition === 'concurrent') db.concurrent = true;
  if (condition === 'missing') current().analysis_raw = { selfReport: report };
  const res = await review(request('reflection', condition === 'forged' ? { ...mark, idea: 'fake' } : mark,
    condition === 'origin' ? 'https://another.example.org' : undefined));
  expect(res.status).toBe(status);
  expect(current().updated_at).toEqual(at);
});

it('retries an uncited comparison for the signed-in owner before saving a concrete answer', async () => {
  simulated(JSON.stringify({ reply: 'Volvé a abrir el archivo por la noche.', basis: 'message', sources: [] }));
  simulated(JSON.stringify({ reply: 'Contaste «Repartimos las diapositivas». ¿Qué tarea delegarías esta vez?', basis: 'profile', sources: ['R1'] }));
  const wire = await (await chat(request('chat', { message, conversationId: conversation, profileVersion: at, fresh: true, useContext: true }))).text();
  expect(wire).toContain('"step":"rewriting"');
  expect(wire).not.toContain('Volvé a abrir');
  expect(wire).toContain('R1 ·');
  expect(db.generate).toHaveBeenCalledTimes(2);
  expect(db.rows.messages.at(-1)?.content).toContain('Repartimos las diapositivas');
  expect(db.rows.messages.some(row => String(row.content).includes('Volvé a abrir'))).toBe(false);
});

it('persists only the safe notice after an unsupported retry and still rechecks profile changes', async () => {
  const compare = () => chat(request('chat', { message, conversationId: conversation, profileVersion: at, fresh: true }));
  const bad = JSON.stringify({ reply: 'Mi borrador sin respaldo', basis: 'message', sources: [] });
  simulated(bad);
  simulated(bad);
  const wire = await (await compare()).text();
  expect(wire).not.toContain('Mi borrador');
  expect(wire).toContain('No pude vincular esta respuesta');
  expect(db.rows.messages.at(-1)?.content).toContain('No pude vincular esta respuesta');
  expect(db.rows.messages.some(row => String(row.content).includes('Mi borrador'))).toBe(false);
  expect(db.generate).toHaveBeenCalledTimes(2);
  simulated(bad);
  simulated(bad, true);
  const stale = await (await compare()).text();
  expect(stale).toContain('profile_changed');
  expect(stale).not.toContain('No pude vincular');
  expect(db.rows.messages.at(-1)?.role).toBe('user');
});

it('never generates from an empty profile for a history comparison, but still checks safety', async () => {
  current().input_texts = [];
  current().analysis_raw = {};
  const wire = await (await chat(request('chat', { message, conversationId: conversation, fresh: true, useContext: true }))).text();
  expect(wire).toContain('No pude vincular esta respuesta');
  expect(db.review).toHaveBeenCalledOnce();
  expect(db.generate).not.toHaveBeenCalled();
  expect(db.rpc.mock.calls.at(-1)).toEqual(['reconcile_rate_limit', expect.objectContaining({ p_actual_input: 0, p_actual_output: 0 })]);
});

it('validates versioned sources before showing or saving any generated tokens and creates no profile copy', async () => {
  simulated(JSON.stringify({ reply, basis: 'reflection', sources: ['R2', 'R4'] }));
  const res = await chat(request('chat', { message, profileVersion: at }));
  const wire = await res.text();
  expect(wire).toContain('"type":"done"');
  expect(wire).toContain('R2, R4');
  expect(wire).not.toContain('reflection');
  expect(db.rows.conversations.at(-1)?.profile_snapshot).toBeNull();
  expect(db.rows.messages.at(-1)?.content).toContain(reply);
  expect(db.rows.messages.at(-1)?.content).not.toContain('diapositivas');
  expect(db.generate.mock.calls[0][0].system).toContain(reflection.alternative);
  expect(db.review).toHaveBeenCalledOnce();
});

it.each(['bad_ref', 'late_edit', 'invalid_json'])('does not release partial or stale provider text on %s', async condition => {
  const draft = condition === 'invalid_json' ? reply : JSON.stringify({ reply, basis: 'reflection',
    sources: condition === 'bad_ref' ? ['R2','R7'] : ['R2','R4'] });
  simulated(draft, condition === 'late_edit');
  // A rejected draft gets one more try. A profile edited meanwhile does not.
  if (condition !== 'late_edit') simulated(draft);
  const wire = await (await chat(request('chat', { conversationId: conversation, message, profileVersion: at }))).text();
  expect(wire).toContain('"type":"error"');
  expect(wire).toContain(condition === 'late_edit' ? 'profile_changed' : 'invalid_attribution');
  expect(wire).not.toContain('Podrías preguntar');
  expect(db.rows.messages.at(-1)?.role).toBe('user');
  expect(db.generate).toHaveBeenCalledTimes(condition === 'late_edit' ? 1 : 2);
});

it('writes once more when the check rejects the first draft, and shows and saves only the second', async () => {
  const warned = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  simulated(JSON.stringify({ reply: 'Escribiste «una frase que nunca escribió».', basis: 'profile', sources: ['R2'] }));
  simulated(JSON.stringify({ reply, basis: 'reflection', sources: ['R2', 'R4'] }));
  const wire = await (await chat(request('chat', { conversationId: conversation, message, profileVersion: at }))).text();
  const events = wire.split('\n\n').filter(Boolean).map(line => JSON.parse(line.slice(6)) as Row);
  expect(events.map(event => event.step ?? event.type)).toEqual(['start', 'checking', 'rewriting', 'checking', 'text', 'done']);
  expect(wire).not.toContain('nunca escribió');
  expect(db.rows.messages.filter(row => row.role === 'assistant').map(row => row.content)).toEqual([
    'Idea anterior que decidiste dejar afuera.', expect.stringContaining(reply)]);
  // The second request keeps every instruction and adds which rule failed, without the rejected text.
  const [first, second] = db.generate.mock.calls.map(([options]) => options);
  expect(second.prompt).toBe(first.prompt);
  expect(second.system.startsWith(first.system)).toBe(true);
  expect(second.system).toContain('había entre comillas palabras que no figuran');
  expect(second.system).not.toContain('nunca escribió');
  // The log says which rule failed and nothing about the person.
  expect(warned.mock.calls).toEqual([['[chat] draft rejected, writing it again', 'quote']]);
  warned.mockRestore();
  // Both drafts were reserved beforehand and both are charged.
  const charges = db.rpc.mock.calls.filter(([name]) => name === 'charge_rate_limit').map(([, row]) => row);
  const [settled] = db.rpc.mock.calls.filter(([name]) => name === 'reconcile_rate_limit').map(([, row]) => row);
  expect(charges).toHaveLength(2);
  expect(settled).toMatchObject({ p_actual_input: 24, p_actual_output: 42, p_estimated_output: 2048,
    p_estimated_input: charges[0].p_est_input + charges[1].p_est_input, p_actual_cost_cents: 2, p_estimated_cost_cents: 2 });
});

it('tells a database failure apart from an exhausted allowance, and generates in neither case', async () => {
  for (const [reviewError, answer, status, error] of [
    [null, { data: [{ allowed: false }] }, 429, 'rate_limited'], [null, { data: null, error: { message: 'down' } }, 503, 'storage_unavailable'],
    ['storage_unavailable', { data: [{ allowed: true }] }, 503, 'storage_unavailable'],
  ] as const) {
    if (reviewError) db.review.mockRejectedValueOnce(new Error(reviewError));
    db.rpc.mockResolvedValue(answer);
    const res = await chat(request('chat', { conversationId: conversation, message, profileVersion: at }));
    expect(res.status).toBe(status);
    expect(await res.json()).toEqual({ ok: false, error });
  }
  expect(db.generate).not.toHaveBeenCalled();
});

it('does not write a second draft without allowance for it', async () => {
  db.rpc.mockResolvedValueOnce({ data: [{ allowed: true }] }).mockResolvedValueOnce({ data: [{ allowed: false }] });
  simulated(reply);
  const wire = await (await chat(request('chat', { conversationId: conversation, message, profileVersion: at }))).text();
  expect(wire).toContain('invalid_attribution');
  expect(wire).not.toContain('rewriting');
  expect(db.generate).toHaveBeenCalledOnce();
  expect(db.rpc.mock.calls.at(-1)).toEqual(['reconcile_rate_limit', expect.objectContaining({ p_actual_input: 12, p_actual_output: 21, p_estimated_output: 1024 })]);
});

it('reads neither profile nor history in isolated mode, but keeps input review active', async () => {
  simulated('¿Qué pasó cuando lo intentaste?');
  const wire = await (await chat(request('chat', { conversationId: conversation, message, useContext: false }))).text();
  expect(wire).toContain('"type":"done"');
  expect(db.review).toHaveBeenCalledOnce();
  expect(db.onRead.mock.calls.map(([op]) => op.table)).toEqual(['consent_records', 'conversations']);
  expect(db.generate.mock.calls[0][0].system).not.toMatch(/diapositivas|BFI/);
  expect(db.generate.mock.calls[0][0].prompt).not.toContain('Idea anterior');
});
it('refuses another account or a stale screen before generating', async () => {
  const stale = await chat(request('chat', { message, profileVersion: '2020-01-01T00:00:00.000Z' }));
  expect(stale.status).toBe(409);
  db.user = 'stranger';
  expect((await chat(request('chat', { message, conversationId: conversation }))).status).toBe(404);
  expect(db.generate).not.toHaveBeenCalled();
});

it('ignores a retired attribution in history even if the row was saved after a correction', async () => {
  db.rows.messages[0].content = 'Old idea that must stay out.\n\nBase de Umbra · R2, R4 · 2026-10-01T00:00:00.000Z';
  simulated(JSON.stringify({ reply: '¿Qué querés probar?', basis: 'message', sources: [] }));
  const response = await chat(request('chat', { message, conversationId: conversation }));
  expect(await response.text()).toContain('"type":"done"');
  expect(db.generate.mock.calls[0][0].prompt).not.toContain('Old idea');
  expect(db.review.mock.calls[0][2].priorAssistantTurn).toBeUndefined();
});

it('keeps all eight portrait topics available, cites only the pair asked about and withdraws secondary questions with the interview', async () => {
  db.rows.psychological_profiles = [];
  db.rows.onboarding_sessions[0].turns = portraitSample();
  db.infer.mockResolvedValue({ modelVersion: 'ridge_v1', bigFive: {
    openness: 76, extraversion: 52, conscientiousness: 68, agreeableness: 58, neuroticism: 41,
  } });
  db.compose.mockResolvedValue({ text: JSON.stringify({
    jungFunctions: {}, archetype: 'sage', archetypeSecondary: '', confidence: 10, reasoning: 'Lectura simbólica',
    reflection: {
      idea: 'Quizás la oportunidad de ensayar distintas versiones te permita compartir una idea antes de elegir una.',
      alternative: 'Puede que inventar historias y cambiar de plan sean dos cosas independientes.',
      trial: 'Mostrá una primera versión y fijate si la conversación te ayuda a elegir.',
      question: '¿Qué parte de una idea necesitás tener clara antes de compartirla?',
      evidence: [{id:'R3',fragment:'invento cuentos sobre los viajes'},{id:'R8',fragment:'pruebo antes de comprometerme'}],
    },
  }), inputTokens: 80, outputTokens: 90 });
  const res = await analyze(request('analyze',{mode:'dynamic',sessionId}));
  expect(res.status).toBe(200);
  expect((await res.json()).data.counts).toMatchObject({ answered:8,written:2 });
  expect(db.infer).toHaveBeenCalledWith([firstWriting,lastWriting].join('\n\n'));
  const version = String(current().updated_at);
  const owner = contextForOwner({...current(),id:profileId,updated_at:version});
  expect(owner.sources).toHaveLength(8);
  expect(owner.reflection).toMatchObject({kind:'model',sources:['R3','R8']});
  const followUps = relatedQuestions(owner);
  expect(followUps.map(item => item.topic)).toEqual(['Deseos y tiempo','Energía y vínculos','Decidir hoy']);
  const { question, sources } = followUps[2];
  simulated(JSON.stringify({basis:'profile',reply:question,sources}));
  const firstChat = await chat(request('chat',{conversationId:conversation,message:'Quiero explorar cómo decido.',profileVersion:version}));
  const output = await firstChat.text();
  expect(output).toContain('"type":"done"');
  expect(output).toContain('R6, R7');
  expect(db.generate.mock.calls[0][0].system).toContain(question);
  expect(db.generate.mock.calls[0][0].system).toContain(firstWriting);
  const withdraw = await review(request('reflection',{...mark,updatedAt:version}));
  expect(withdraw.status).toBe(200);
  const updated = (await withdraw.json()).data.updatedAt;
  const closed = contextForOwner({...current(),id:profileId,updated_at:updated});
  expect(closed.sources).toEqual([]);
  expect(relatedQuestions(closed)).toEqual([]);
  expect((await chat(request('chat',{message,profileVersion:version}))).status).toBe(409);
  expect(db.generate).toHaveBeenCalledTimes(1);
});
