// @vitest-environment node
import { expect, it } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { QuestionChangedError } from '@/lib/errors';
import { buildFallbackOpenTextQuestion, emptyWorkingProfile } from '@/lib/prompts/onboarding-conductor';
import type { OnboardingSessionState, OnboardingTurn } from '@/types';
import { attachAnswer, commitConductorTurn, commitFallbackTurn, undoLastAnsweredTurn } from './session-store';

const now = '2026-09-07T12:00:00.000Z';
const q = buildFallbackOpenTextQuestion(0, []);
const other = buildFallbackOpenTextQuestion(1, [q.id]);
const answer = { type:'open_text' as const, questionId:q.id, text:'Hoy preparé un examen y descansé un rato.', answeredAt:now };
const turn: OnboardingTurn = { question:q, answer:null, signals:[], insights:[] };
const session: OnboardingSessionState = { sessionId:'session', startedAt:now, updatedAt:now, status:'in_progress', workingProfile:emptyWorkingProfile(), flags:{ seeded:true }, turns:[turn] };

function storage() {
  let row: Record<string, unknown> = { id:session.sessionId, started_at:now, updated_at:now, status:session.status, turns:session.turns, working_profile:session.workingProfile, flags:session.flags };
  const svc = {
    from: (table:string) => {
      expect(table).toBe('onboarding_sessions');
      const filters: [string,unknown][] = [];
      let update: Record<string,unknown> = {};
      const query = {
        update: (patch:Record<string,unknown>) => { update = patch; return query; },
        select: () => query,
        eq: (field:string,value:unknown) => { filters.push([field,value]); return query; },
        maybeSingle: async () => {
          if (filters.some(([k,v]) => row[k] !== v)) return { data:null, error:null };
          row = { ...row, ...update };
          return { data:row, error:null };
        },
      };
      return query;
    },
  };
  return svc as unknown as SupabaseClient;
}

it('undo reopens only the answered question, clears derived state and fences off stale provider writes', async () => {
  const db = storage();
  const answered = await attachAnswer(db,session,answer);
  const after = await commitConductorTurn(db,answered,{
    nextQuestion:other, done:false, updatedProfile:{ ...emptyWorkingProfile(), overallConfidence:72 },
    signalsCaptured:[{ dimension:'openness', direction:'high', strength:60, source:{ questionId:q.id } }],
    insights:[{ id:'one', text:'Posibilidad por revisar', tone:'tension' }],
  });
  expect(after.turns[0].signals).toHaveLength(1);
  const undone = await undoLastAnsweredTurn(db,after);
  expect(undone.turns).toEqual([turn]);
  expect(undone.flags.seeded).toBe(true);
  expect(undone.workingProfile).toEqual(emptyWorkingProfile());
  await expect(commitFallbackTurn(db,answered,other)).rejects.toBeInstanceOf(QuestionChangedError);
  const corrected = await attachAnswer(db,undone,{ ...answer, text:'Decidí tomarme un día de descanso.' });
  expect(corrected.turns).toHaveLength(1);
  expect(corrected.turns[0].answer).not.toEqual(answer);
});

it('commits the final interpretation and the completed status together', async () => {
  const db = storage();
  const answered = await attachAnswer(db,session,answer);
  const done = await commitConductorTurn(db,answered,{
    nextQuestion:null, done:true, updatedProfile:emptyWorkingProfile(), signalsCaptured:[], insights:[],
  });
  expect(done.status).toBe('completed');
  expect(done.completedAt).toBeTruthy();
  expect(done.turns.map(t => t.answer)).toEqual([answer]);
  await expect(undoLastAnsweredTurn(db,done)).rejects.toBeInstanceOf(QuestionChangedError);
});
