import { QuestionChangedError } from '@/lib/errors';
import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  OnboardingAnswer,
  OnboardingQuestion,
  OnboardingSessionState,
  OnboardingSessionStatus,
  OnboardingTurn,
  WorkingProfile,
} from '@/types';
import {
  emptyWorkingProfile,
  type ConductorResponse,
} from '@/lib/prompts/onboarding-conductor';

type Svc = SupabaseClient;

interface DbRow {
  id: string;
  user_id: string;
  status: OnboardingSessionStatus;
  turns: OnboardingTurn[];
  working_profile: WorkingProfile;
  flags: Record<string, unknown>;
  started_at: string;
  updated_at: string;
  completed_at: string | null;
}

function rowToState(row: DbRow): OnboardingSessionState {
  return {
    sessionId: row.id,
    status: row.status,
    turns: row.turns,
    workingProfile: row.working_profile,
    flags: row.flags ?? {},
    startedAt: row.started_at,
    updatedAt: row.updated_at,
    completedAt: row.completed_at ?? undefined,
  };
}

export async function createSession(svc: Svc, userId: string): Promise<OnboardingSessionState> {
  const { data, error } = await svc
    .from('onboarding_sessions')
    .insert({
      user_id: userId,
      status: 'in_progress',
      turns: [],
      working_profile: emptyWorkingProfile(),
      flags: {},
    })
    .select('*')
    .single();
  if (error || !data) {
    throw new Error(`[session-store] createSession failed: ${error?.message ?? 'unknown'}`);
  }
  return rowToState(data as DbRow);
}

/**
 * Creates a seeded session from an external retrato (ChatGPT output). The
 * working profile starts empty. Source flags mark the
 * session so the conductor knows to run in refinement mode.
 */
export async function createSeededSession(
  svc: Svc,
  userId: string,
  workingProfile: WorkingProfile,
  rawSeedText: string,
): Promise<OnboardingSessionState> {
  const { data, error } = await svc
    .from('onboarding_sessions')
    .insert({
      user_id: userId,
      status: 'in_progress',
      turns: [],
      working_profile: workingProfile,
      flags: {
        seeded: true,
        seedSource: 'chatgpt',
        seedLength: rawSeedText.length,
        // Persist the full pasted text inside the session flags so the
        // downstream analyze route can recover the retrato and prepend
        // it to the final texts array. Without this, seeded users end
        // up with analysis grounded only in the 2-3 refinement turns,
        // losing the whole imported portrait (codex P1 finding, commit
        // f185d25). Size bounded by SeedRequestSchema.max(14000).
        seedText: rawSeedText,
      },
    })
    .select('*')
    .single();
  if (error || !data) {
    throw new Error(
      `[session-store] createSeededSession failed: ${error?.message ?? 'unknown'}`,
    );
  }
  return rowToState(data as DbRow);
}

export async function loadLatestInProgressSession(
  svc: Svc,
  userId: string,
): Promise<OnboardingSessionState | null> {
  const { data, error } = await svc
    .from('onboarding_sessions')
    .select('*')
    .eq('user_id', userId)
    .eq('status', 'in_progress')
    .order('updated_at', { ascending: false })
    .limit(5);
  if (error) {
    throw new Error(`[session-store] loadLatestInProgressSession failed: ${error.message}`);
  }
  const rows = Array.isArray(data) ? (data as DbRow[]) : [];
  for (const row of rows) {
    const state = rowToState(row);
    if (state.turns.length > 0 && state.flags?.seeded !== true) {
      return state;
    }
  }
  return null;
}

export async function loadSession(
  svc: Svc,
  userId: string,
  sessionId: string,
): Promise<OnboardingSessionState> {
  const { data, error } = await svc
    .from('onboarding_sessions')
    .select('*')
    .eq('id', sessionId)
    .eq('user_id', userId)
    .maybeSingle();
  if (error) {
    throw new Error(`[session-store] loadSession failed: ${error.message}`);
  }
  if (!data) {
    return createSession(svc, userId);
  }
  return rowToState(data as DbRow);
}

async function updateSession(
  svc: Svc,
  session: OnboardingSessionState,
  patch: Partial<
    Pick<DbRow, 'status' | 'turns' | 'working_profile' | 'flags' | 'completed_at'>
  >,
): Promise<OnboardingSessionState> {
  // A slow provider reply or another tab must not restore an undone answer.
  const nextTime = Math.max(Date.now(), Date.parse(session.updatedAt) + 1);
  const { data, error } = await svc
    .from('onboarding_sessions')
    .update({ ...patch, updated_at: new Date(nextTime).toISOString() })
    .eq('id', session.sessionId)
    .eq('status', 'in_progress')
    .eq('updated_at', session.updatedAt)
    .select('*')
    .maybeSingle();
  if (error) throw new Error(`[session-store] updateSession failed: ${error.message}`);
  if (!data) throw new QuestionChangedError();
  return rowToState(data as DbRow);
}

/**
 * Attaches a user's `previousAnswer` to the most recent turn that is still
 * waiting on one. If no turn is pending (e.g. first call) this is a no-op.
 */
export async function attachAnswer(
  svc: Svc,
  session: OnboardingSessionState,
  answer: OnboardingAnswer,
): Promise<OnboardingSessionState> {
  const turns = [...session.turns];
  const idx = turns.findIndex((t) => t.answer === null);
  if (idx === -1) return session;
  turns[idx] = { ...turns[idx], answer };
  return updateSession(svc, session, { turns });
}

/**
 * Commits a conductor response: appends the new question as a pending turn
 * and replaces the working profile with the updated one.
 */
export async function commitConductorTurn(
  svc: Svc,
  session: OnboardingSessionState,
  parsed: ConductorResponse,
): Promise<OnboardingSessionState> {
  const turns = [...session.turns];
  if (parsed.signalsCaptured.length > 0) {
    // An earlier neutral answer can legitimately have no signals.
    const idx = turns.length - 1;
    if (idx >= 0 && turns[idx].answer !== null) {
      turns[idx] = {
        ...turns[idx],
        signals: parsed.signalsCaptured,
        insights: parsed.insights.map((i) => i.text),
      };
    }
  }
  if (parsed.nextQuestion) {
    turns.push({
      question: parsed.nextQuestion,
      answer: null,
      signals: [],
      insights: [],
    });
  }
  return updateSession(svc, session, {
    turns,
    working_profile: parsed.updatedProfile,
    ...(parsed.done ? { status: 'completed' as const, completed_at: new Date().toISOString() } : {}),
  });
}

export async function commitInterviewTurn(
  svc: Svc,
  session: OnboardingSessionState,
  question: OnboardingQuestion,
  degraded = false,
): Promise<OnboardingSessionState> {
  const turns = [...session.turns];
  turns.push({
    question,
    answer: null,
    signals: [],
    insights: [],
  });
  // Merge `degraded: true` into the existing flags instead of replacing the
  // whole object. Replacing wipes `seeded: true` and other prior flags, which
  // silently reverts a seeded session to the normal 8-turn flow on the next
  // request after a fallback. Flagged in codex review 2026-04-14.
  return updateSession(svc, session, {
    turns,
    ...(degraded ? { flags: { ...session.flags, degraded: true } } : {}),
  });
}

export function commitFallbackTurn(svc: Svc, session: OnboardingSessionState, question: OnboardingQuestion) {
  return commitInterviewTurn(svc, session, question, true);
}

export async function markCompleted(svc: Svc, session: OnboardingSessionState): Promise<void> {
  await updateSession(svc, session, { status:'completed', completed_at:new Date().toISOString() });
}

/** Reopen exactly the previous question. Leave the removed answer and
 * derived estimates out of the next request, including on seeded sessions. */
export async function undoLastAnsweredTurn(
  svc: Svc,
  session: OnboardingSessionState,
): Promise<OnboardingSessionState> {
  const turns = [...session.turns];
  while (turns.length && !turns[turns.length - 1].answer) turns.pop();
  if (!turns.length) return session;
  const last = turns.length - 1;
  turns[last] = { ...turns[last], answer: null, signals: [], insights: [] };
  return updateSession(svc, session, { turns, working_profile: emptyWorkingProfile() });
}

export async function markAbandoned(svc: Svc, sessionId: string): Promise<void> {
  await svc
    .from('onboarding_sessions')
    .update({
      status: 'abandoned',
      updated_at: new Date().toISOString(),
    })
    .eq('id', sessionId).eq('status', 'in_progress');
}
