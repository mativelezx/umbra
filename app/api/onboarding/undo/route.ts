import { z } from 'zod';
import { createEdgeClient, createEdgeServiceClient } from '@/lib/supabase/edge';
import { withErrorHandler } from '@/lib/api/with-error-handler';
import {
  ConsentRequiredError,
  NotFoundError,
  SessionExpiredError,
} from '@/lib/errors';
import { visibleTurn } from '@/lib/onboarding/visible';
import { loadSession, undoLastAnsweredTurn } from '@/lib/onboarding/session-store';

export const runtime = 'edge';

const UndoRequestSchema = z.object({
  sessionId: z.string().uuid(),
  questionId: z.string().min(1).max(64).optional(),
});

/**
 * POST /api/onboarding/undo
 *
 * Removes the user's most recent answered turn (and any pending turn
 * queued after it) so they can revise their previous answer. Returns
 * the updated session state so the client can re-render the last
 * answered turn's question with the previous answer pre-filled.
 *
 * Fase 3.4 del IMPLEMENTATION_PLAN.md. Reduces the "single chance"
 * anxiety of the onboarding flow — users can reconsider without
 * starting over. PAIR cap. 5 Feedback + Control heuristic.
 */
export const POST = withErrorHandler(async (req) => {
  const body = UndoRequestSchema.parse(await req.json());
  const response = new Response();
  const supabase = createEdgeClient(req, response);

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new SessionExpiredError();

  const { data: consent } = await supabase
    .from('consent_records')
    .select('id')
    .eq('user_id', user.id)
    .limit(1)
    .maybeSingle();
  if (!consent) throw new ConsentRequiredError();

  // loadSession intentionally creates a session for a missing resume target.
  // Undo must never have that side effect, including for another user's ID.
  const { data: owned, error: ownershipError } = await supabase
    .from('onboarding_sessions').select('id').eq('id', body.sessionId).eq('user_id', user.id).maybeSingle();
  if (ownershipError) return Response.json({ ok: false, error: 'storage_unavailable' }, { status: 503 });
  if (!owned) throw new NotFoundError('onboarding_session');

  const service = createEdgeServiceClient();
  const session = await loadSession(service, user.id, body.sessionId);

  if (session.sessionId !== body.sessionId) {
    throw new NotFoundError('onboarding_session');
  }

  if (session.status !== 'in_progress') {
    return Response.json({ ok: false, error: 'session_closed' }, { status: 409 });
  }
  const pending = session.turns.find(t => !t.answer);
  const last = session.turns.filter(t => t.answer).at(-1);
  if (!last || (body.questionId && pending?.question.id !== body.questionId)) {
    return Response.json({ ok: false, error: 'question_changed' }, { status: 409 });
  }
  const updated = await undoLastAnsweredTurn(service, session);
  return {
    sessionId: updated.sessionId,
    turn: visibleTurn(updated.turns[updated.turns.length - 1]),
    turnNumber: updated.turns.length,
    previousAnswer: last.answer,
  };
});
