// @vitest-environment node
import { beforeEach, expect, it, vi } from 'vitest';
import { CrisisDetected } from '@/lib/errors';
import type { OnboardingSessionState, OnboardingTurn } from '@/types';
import { emptyWorkingProfile, buildFallbackOpenTextQuestion } from '@/lib/prompts/onboarding-conductor';
import { portraitSample } from './portrait-fixture.test-helpers';
import { endings } from './portrait';
import { exampleTurns } from '@/lib/demo/context-case';

const fixture = vi.hoisted(() => ({
  session: null as OnboardingSessionState | null,
  abandon:vi.fn(), attach:vi.fn(), review:vi.fn(),
  charge: vi.fn(), provider: vi.fn(), completed: vi.fn(), fallback: vi.fn(), interview: vi.fn(), commit:vi.fn(),
}));
vi.mock('@/lib/supabase/edge', () => ({
  createEdgeClient: () => ({
    auth: { getUser: async () => ({ data: { user: { id: 'qa-owner' } } }) },
    from: () => {
      const query = { select: () => query, eq: () => query, limit: () => query,
        maybeSingle: async () => ({ data: { id: 'consent' }, error: null }) };
      return query;
    },
  }),
  createEdgeServiceClient: () => ({ rpc: fixture.charge }),
}));
vi.mock('@/lib/onboarding/session-store', () => ({
  loadSession: async () => fixture.session,
  createSession: vi.fn(), attachAnswer: fixture.attach, commitConductorTurn: fixture.commit,
  commitFallbackTurn: fixture.fallback, commitInterviewTurn: fixture.interview,
  markCompleted: fixture.completed, markAbandoned: fixture.abandon,
}));
vi.mock('@/lib/claude/client', () => ({ claudeText: fixture.provider, getHaikuModelId: () => 'unused', getModelId: () => 'unused' }));
vi.mock('@/lib/chat/review', () => ({ reviewInput: fixture.review }));
import { POST } from '@/app/api/onboarding/next/route';

const sessionId = '00000000-0000-4000-8000-000000000002';
const question = buildFallbackOpenTextQuestion(0, []);
const turn = (writing: boolean): OnboardingTurn => ({ question, insights: [], signals: [],
  answer: writing
    ? { type: 'open_text', questionId: question.id, answeredAt: '2026-09-07T00:00:00Z', text: 'Texto ficticio escrito para QA.' }
    : { type: 'polarity', questionId: question.id, answeredAt: '2026-09-07T00:00:00Z', value: 50 },
});
const run = () => POST(new Request('http://localhost/api/onboarding/next', {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ sessionId, previousAnswer: null }),
}));
beforeEach(() => {
  vi.clearAllMocks();
  fixture.session = { sessionId, status: 'in_progress', turns: [], workingProfile: emptyWorkingProfile(),
    flags: { seeded: true }, startedAt: '2026-09-07', updatedAt: '2026-09-07' };
  fixture.fallback.mockImplementation(async (_service, session: OnboardingSessionState, next: OnboardingTurn['question']) => ({
    ...session, turns: [...session.turns, { question: next, answer: null, insights: [], signals: [] }],
  }));
});
it.each([
  { choices: ['1'], expected: 'umbra-comparison-v1' },
  { choices: ['1', 'action'], expected: 'umbra-margin-contrast-v1' },
  { choices: ['1', 'single'], expected: 'umbra-margin-v1' },
  { choices: ['1', 'single', '75'], expected: 'umbra-observe-v1' },
  { choices: ['1', 'both', '50'], expected: 'umbra-difference-v1' },
])('advances to $expected without billing or setting a degraded state', async ({ choices, expected }) => {
  fixture.session!.flags = {};
  fixture.session!.turns = exampleTurns(choices);
  fixture.interview.mockImplementation(fixture.fallback.getMockImplementation()!);
  const response = await run();
  expect((await response.json()).data).toMatchObject({ done: false, turnNumber: choices.length + 1, turn: { question: { id: expected } } });
  expect(fixture.interview).toHaveBeenCalledOnce();
  expect(fixture.charge).not.toHaveBeenCalled();
  expect(fixture.provider).not.toHaveBeenCalled();
  expect(fixture.fallback).not.toHaveBeenCalled();
});

it.each([3, 8])('stops at %i answered cards without charging for another question', async limit => {
  fixture.session!.flags = { seeded: limit === 3 };
  fixture.session!.turns = [turn(true), ...Array.from({ length: limit - 1 }, () => turn(false))];
  const response = await run();
  expect(response.status).toBe(200);
  expect((await response.json()).data).toMatchObject({ done: true, turnNumber: limit, maxTurns: limit });
  expect(fixture.completed).toHaveBeenCalledOnce();
  expect(fixture.charge).not.toHaveBeenCalled(); expect(fixture.provider).not.toHaveBeenCalled();
});
it('reserves the last seeded question for the person to write, without a provider call', async () => {
  fixture.session!.turns = [turn(false), turn(false)];
  const response = await run();
  expect((await response.json()).data).toMatchObject({ done: false, turnNumber: 3, turn: { answer: null, question: { type: 'open_text' } } });
  expect(fixture.fallback).toHaveBeenCalledOnce(); expect(fixture.charge).not.toHaveBeenCalled();
});
it('resumes an old unanswered non-writing card without duplicating it', async () => {
  const pending: OnboardingTurn = { question: {
    id: 'qa-pending', turnIndex: 6, type: 'polarity', prompt: 'Pregunta ficticia', probe: { kind: 'open' },
    axis: { dimension: 'openness' }, leftPole: { label: 'A', meaning: 'A' }, rightPole: { label: 'B', meaning: 'B' },
  }, answer: null, insights: [], signals: [] };
  fixture.session!.turns = [...Array.from({ length: 6 }, () => turn(false)), pending];
  const response = await run();
  expect((await response.json()).data).toMatchObject({ done: false, turn: { question: { id: 'qa-pending', type: 'polarity', leftPole: { label: 'A' } }, answer: null } });
  expect(fixture.fallback).not.toHaveBeenCalled(); expect(fixture.charge).not.toHaveBeenCalled();
});
it('discards a proposed direction and private insight for an unqualified midpoint', async () => {
  const midpoint = turn(false);
  midpoint.question = {
    id:question.id, turnIndex:0, type:'polarity', prompt:'Pregunta ficticia',
    leftPole:{ label:'A' }, rightPole:{ label:'B' },
  };
  fixture.session!.flags = {};
  fixture.session!.turns = [midpoint];
  const next = buildFallbackOpenTextQuestion(1,[question.id]);
  const response = {
    updatedProfile:{ ...emptyWorkingProfile(), overallConfidence:89, turnsAnswered:1 },
    signalsCaptured:[{ dimension:'openness', direction:'high', strength:90, source:{ questionId:question.id } }],
    insights:[{ id:'i1', text:'Una hipótesis sin apoyo', tone:'discovery' }],
    done:false, nextQuestion:next,
  };
  fixture.charge.mockResolvedValue({ data:{ allowed:true } });
  fixture.provider.mockResolvedValue({ text:JSON.stringify(response), inputTokens:100, outputTokens:100 });
  fixture.commit.mockResolvedValue({ ...fixture.session, turns:[midpoint, { question:next, answer:null, signals:[], insights:[] }] });
  const result = await run();
  expect(result.status).toBe(200);
  expect(fixture.commit.mock.calls[0]?.[2]).toMatchObject({
    insights:[], signalsCaptured:[], updatedProfile:{ overallConfidence:0, turnsAnswered:1 },
  });
  const data = await result.json();
  expect(data.data.turn.question).not.toHaveProperty('probe');
  expect(data.data).not.toHaveProperty('workingProfile');
  expect(fixture.fallback).not.toHaveBeenCalled();
});
it.each(['classifier_error', 'high'] as const)('blocks downstream processing on %s and preserves the active session only for an outage', async severity => {
  fixture.session!.turns = [{ question, signals:[], insights:[], answer:null }];
  fixture.review.mockRejectedValueOnce(new CrisisDetected(severity));
  const response = await POST(new Request('http://localhost/api/onboarding/next', {
    method:'POST', headers:{ 'content-type':'application/json' },
    body:JSON.stringify({ sessionId, previousAnswer:turn(true).answer }),
  }));
  expect(response.status).toBe(451);
  expect(await response.json()).toMatchObject({ ok:false, error:'crisis', severity });
  expect(fixture.abandon).toHaveBeenCalledTimes(severity === 'classifier_error' ? 0 : 1);
  expect(fixture.attach).not.toHaveBeenCalled();
  expect(fixture.commit).not.toHaveBeenCalled();
  expect(fixture.provider).not.toHaveBeenCalled();
});

it.each([true, false])('starts and advances prepared portrait prompts without calling a generator (seeded: %s)', async seeded => {
  const turns = portraitSample(seeded);
  fixture.session!.flags = { seeded };
  fixture.interview.mockImplementation(fixture.fallback.getMockImplementation()!);
  for (let i = 0; i < turns.length - 1; i++) {
    fixture.session!.turns = turns.slice(0, i);
    const res = await run();
    expect((await res.json()).data).toMatchObject({
      turnNumber: i + 1, maxTurns: turns.length, done: false, turn: {
        question: { id: turns[i].question.id, prompt: turns[i].question.prompt }, answer: null, signals: [], insights: [],
      },
    });
  }
  expect(fixture.charge).not.toHaveBeenCalled();
  expect(fixture.provider).not.toHaveBeenCalled();
  expect(fixture.completed).not.toHaveBeenCalled();
});

it.each([
  { seeded: false, text: '{"id":"company"}', expected: endings.company, fallback: false },
  { seeded: true, text: '{"id":"rhythm"}', expected: endings.rhythm, fallback: false },
  { seeded: false, text: '{"id":"company","prompt":"Contenido ajeno"}', expected: endings.fork, fallback: true },
  { seeded: false, text: '{"id":"constructor"}', expected: endings.fork, fallback: true },
  { seeded: false, text: 'inválido', expected: endings.fork, fallback: true },
])('constrains the final generated choice to approved prompts ($text)', async ({ seeded, text, expected, fallback }) => {
  const turns = portraitSample(seeded);
  fixture.session!.flags = { seeded };
  fixture.session!.turns = turns.slice(0, -1);
  fixture.interview.mockImplementation(fixture.fallback.getMockImplementation()!);
  fixture.charge.mockResolvedValue({ data: { allowed: true } });
  fixture.provider.mockResolvedValue({ text, inputTokens: 140, outputTokens: 12 });
  const res = await run();
  expect(res.status).toBe(200);
  const payload = (await res.json()).data;
  expect(payload).toMatchObject({ turnNumber: turns.length, done: false,
    turn: { question: { id: turns.at(-1)!.question.id, prompt: expected, type: 'open_text' }, answer: null, insights: [], signals: [] } });
  expect(fixture.provider).toHaveBeenCalledTimes(1);
  expect(fixture.provider.mock.calls[0][0].maxTokens).toBe(80);
  expect(fixture.charge.mock.calls.map(call => call[0])).toEqual(['charge_rate_limit', 'reconcile_rate_limit']);
  expect(fixture.fallback).toHaveBeenCalledTimes(fallback ? 1 : 0);
  expect(fixture.interview).toHaveBeenCalledTimes(fallback ? 0 : 1);
  expect(fixture.completed).not.toHaveBeenCalled();
  expect(fixture.commit).not.toHaveBeenCalled();
});

it('does not reinterpret the last answer on resume or bypass the request limit', async () => {
  const turns = portraitSample();
  fixture.session!.flags = {};
  fixture.session!.turns = turns.slice(0, -1);
  fixture.charge.mockResolvedValue({ data: { allowed: false } });
  expect((await run()).status).toBe(429);
  expect(fixture.interview).not.toHaveBeenCalled();
  expect(fixture.fallback).not.toHaveBeenCalled();
  fixture.session!.turns.push({ ...turns.at(-1)!, answer: null });
  expect((await (await run()).json()).data.turn.question.prompt).toBe(endings.fork);
  expect(fixture.provider).not.toHaveBeenCalled();
  expect(fixture.charge).toHaveBeenCalledTimes(1);
});
