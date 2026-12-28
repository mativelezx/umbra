import { z } from 'zod';
import { createEdgeClient, createEdgeServiceClient } from '@/lib/supabase/edge';
import { withErrorHandler } from '@/lib/api/with-error-handler';
import {
  ClaudeError,
  ConsentRequiredError,
  CrisisDetected,
  QuestionChangedError,
  RateLimitError,
  SessionExpiredError,
} from '@/lib/errors';
import { claudeText, getHaikuModelId } from '@/lib/claude/client';
import { costUsdCents } from '@/lib/claude/pricing';
import { reviewInput } from '@/lib/chat/review';
import {
  BANNED_INSIGHT_RE,
  buildFallbackOpenTextQuestion,
  buildOnboardingConductorPrompt,
  ConductorResponseSchema,
  DEFAULT_CONFIDENCE_THRESHOLD,
  DEFAULT_MAX_TURNS,
  emptyWorkingProfile,
  normalizeConductorJson,
  OnboardingAnswerSchema,
} from '@/lib/prompts/onboarding-conductor';
import {
  attachAnswer,
  commitConductorTurn,
  commitFallbackTurn,
  commitInterviewTurn,
  createSession,
  loadLatestInProgressSession,
  loadSession,
  markAbandoned,
  markCompleted,
} from '@/lib/onboarding/session-store';
import { transcriptCharLength } from '@/lib/onboarding/serialize';
import { matchesQuestion, polarityPosition } from '@/lib/onboarding/answer';
import { visibleTurn } from '@/lib/onboarding/visible';
import { turnPolicy } from '@/lib/onboarding/turn-policy';
import { nextContrastQuestion } from '@/lib/onboarding/contrast';
import { nextPortraitStep, portraitClosing } from '@/lib/onboarding/portrait';
import { buildClosingPrompt, selectedClosing } from '@/lib/prompts/portrait-closing';
import type { OnboardingNextResponse, OnboardingTurn } from '@/types';

// Nontrivial provider calls can exceed Edge's 25-second first-response limit.
export const runtime = 'nodejs';
export const maxDuration = 120;

// Extracts the first JSON object from a Claude response, stripping
// markdown code fences and scanning brace-matched positions. Returns
// null if no balanced object is found.
function extractJsonObject(text: string): string | null {
  let s = text.trim();
  // Strip ```json ... ``` or ``` ... ``` fences if present.
  const fenceMatch = s.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/);
  if (fenceMatch) s = fenceMatch[1].trim();

  const start = s.indexOf('{');
  if (start === -1) return null;

  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = start; i < s.length; i++) {
    const ch = s[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) return s.slice(start, i + 1);
    }
  }
  return null;
}

const NextRequestSchema = z.object({
  sessionId: z.string().uuid().nullable(),
  previousAnswer: OnboardingAnswerSchema.nullable(),
});

const DAILY_TOKEN_CAP = Number(process.env.DAILY_TOKEN_CAP ?? 80000);
const DAILY_COST_CAP_CENTS = Number(process.env.DAILY_COST_CAP_CENTS ?? 200);

export const POST = withErrorHandler(async (req) => {
  const body = NextRequestSchema.parse(await req.json());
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

  const service = createEdgeServiceClient();

  let session = body.sessionId
    ? await loadSession(service, user.id, body.sessionId)
    : (!body.previousAnswer && typeof loadLatestInProgressSession === 'function'
        ? await loadLatestInProgressSession(service, user.id)
        : null) ?? (await createSession(service, user.id));

  const sessionMaxTurns = session.flags?.seeded === true ? 3 : DEFAULT_MAX_TURNS;
  const reply = (turn: OnboardingTurn, number: number, done: boolean): OnboardingNextResponse => ({
    sessionId: session.sessionId, turn: visibleTurn(turn), done,
    turnNumber: Math.min(number, sessionMaxTurns), maxTurns: sessionMaxTurns,
  });
  if (session.status === 'abandoned') {
    return Response.json({ ok: false, error: 'session_closed' }, { status: 409 });
  }
  if (session.status === 'completed' && session.turns.length) {
    return reply(session.turns[session.turns.length - 1], session.turns.length, true);
  }

  if (body.previousAnswer) {
    const waiting = session.turns.find(turn => turn.answer === null);
    if (!waiting || !matchesQuestion(waiting.question, body.previousAnswer)) {
      return Response.json({ ok: false, error: 'question_changed' }, { status: 409 });
    }
    const writing = body.previousAnswer.type === 'open_text' ? body.previousAnswer.text : body.previousAnswer.context;
    if (writing) {
      try {
        await reviewInput(service, user.id, { message: writing });
      } catch (e) {
        // An unavailable review is not a finding about the person. Do
        // not attach the draft, advance or abandon their earlier answers.
        if (e instanceof CrisisDetected && e.severity !== 'classifier_error') {
          await markAbandoned(service, session.sessionId);
        }
        throw e;
      }
    }
    session = await attachAnswer(service, session, body.previousAnswer);
  }

  // Resuming must return the unanswered card, not append another one or
  // consume another provider call. This also recovers older long sessions.
  const pendingTurn = session.turns.find(turn => turn.answer === null);
  if (!body.previousAnswer && pendingTurn) {
    return reply(pendingTurn, session.turns.indexOf(pendingTurn) + 1, false);
  }
  const policy = turnPolicy(session.turns, sessionMaxTurns);
  if (policy.complete) {
    await markCompleted(service, session);
    const answered = session.turns.filter(turn => turn.answer !== null);
    return reply(answered[answered.length - 1], answered.length, true);
  }
  if (policy.needsWriting) {
    const pending = session.turns.find(turn => turn.answer === null && turn.question.type === 'open_text');
    const updated = pending ? session : await commitFallbackTurn(service, session, buildFallbackOpenTextQuestion(session.turns.length, session.turns.map(t => t.question.id)));
    return reply(pending ?? updated.turns[updated.turns.length - 1], sessionMaxTurns, false);
  }

  // Only advance a reviewed, owner-scoped session. A known card needs
  // neither a generation request nor a provisional personality estimate.
  const isSeeded = session.flags?.seeded === true;
  const portrait = nextPortraitStep(session.turns, isSeeded);
  const closing = portrait && session.turns.length + 1 === sessionMaxTurns ? portrait : null;
  const card = portrait ? (closing ? null : portrait) : nextContrastQuestion(session.turns, isSeeded);
  if (card) {
    const updated = await commitInterviewTurn(service, session, card);
    return reply(updated.turns[updated.turns.length - 1], updated.turns.length, false);
  }

  const today = new Date().toISOString().slice(0, 10);
  const haiku = getHaikuModelId();
  const estInput = 4500 + Math.ceil(transcriptCharLength(session.turns) / 4);
  const estOutput = 2000;
  const estCostCents = costUsdCents(haiku, estInput, estOutput);

  const { data: charge, error: chargeErr } = await service.rpc('charge_rate_limit', {
    p_user_id: user.id,
    p_day: today,
    p_est_input: estInput,
    p_est_output: estOutput,
    p_est_cost_cents: estCostCents,
    p_daily_token_cap: DAILY_TOKEN_CAP,
    p_daily_cost_cap_cents: DAILY_COST_CAP_CENTS,
  });
  if (chargeErr) {
    console.error('[onboarding/next] charge_rate_limit failed', chargeErr);
    throw new ClaudeError(chargeErr);
  }
  const chargeRow = Array.isArray(charge) ? charge[0] : charge;
  if (!chargeRow?.allowed) throw new RateLimitError(86400);

  const turnNumber = session.turns.length + 1;
  // Seeded sessions run shorter (3 refinement turns) with independent user input.
  const { system, prompt } = closing ? buildClosingPrompt(session.turns) : buildOnboardingConductorPrompt({
    priorTurns: session.turns,
    workingProfile: session.workingProfile,
    previousAnswer: body.previousAnswer,
    turnNumber,
    maxTurns: sessionMaxTurns,
    confidenceThreshold: DEFAULT_CONFIDENCE_THRESHOLD,
    seeded: isSeeded,
  });

  let actualInput = 0;
  let actualOutput = 0;
  let actualCost = 0;

  try {
    const result = await claudeText({
      system,
      prompt,
      model: haiku,
      temperature: 0.4,
      maxTokens: closing ? 80 : 4096,
    });
    actualInput = result.inputTokens;
    actualOutput = result.outputTokens;
    actualCost = costUsdCents(haiku, actualInput, actualOutput);

    const json = extractJsonObject(result.text);
    if (!json) throw new Error('conductor_no_json');

    if (closing) {
      // Only the ID is suggested. The wording, scoring and maximum
      // length stay under application control, including after an undo.
      const question = portraitClosing(null, isSeeded, selectedClosing(JSON.parse(json)));
      const updated = await commitInterviewTurn(service, session, question);
      return reply(updated.turns[updated.turns.length - 1], updated.turns.length, false);
    }

    const repaired = normalizeConductorJson(JSON.parse(json), turnNumber);
    const proposed = ConductorResponseSchema.parse(repaired);
    // A midpoint on its own supplies no directional evidence. Forget any
    // speculative labels the conductor may have assigned to it.
    const last = session.turns[session.turns.length - 1]?.answer;
    if (!last || (last.type === 'polarity' && polarityPosition(last.value) === 'middle' && !last.context)) {
      proposed.signalsCaptured = [];
      proposed.insights = [];
      proposed.updatedProfile = last ? { ...session.workingProfile, turnsAnswered: session.turns.length } : emptyWorkingProfile();
    }
    if (!proposed.done && !proposed.nextQuestion) throw new Error('missing_question');
    if (session.turns.length === 0 && proposed.nextQuestion?.type !== 'open_text') {
      proposed.nextQuestion = buildFallbackOpenTextQuestion(0, []);
      proposed.done = false;
    }
    const next = proposed.nextQuestion;
    if (next) {
      const options = next.type === 'multi_choice' || next.type === 'scenario' ? next.options
        : next.type === 'metaphor' ? next.cards : next.type === 'ranking' ? next.items : [];
      if (new Set(options.map(option => option.id)).size !== options.length) throw new Error('duplicate_options');
      if (next.id.startsWith('umbra-') || session.turns.some(turn => turn.question.id === next.id)) next.id = crypto.randomUUID();
      if (next.type === 'open_text') {
        next.minWords = Math.max(10, Math.min(next.minWords, 20));
        next.maxWords = Math.max(120, next.maxWords);
      }
    }
    const parsed = proposed.done && !policy.hasWriting ? {
      ...proposed, done: false, nextQuestion: buildFallbackOpenTextQuestion(turnNumber - 1, session.turns.map(t => t.question.id)),
    } : proposed;

    const cleanInsights = parsed.insights.filter(
      (i) => !BANNED_INSIGHT_RE.test(i.text),
    );

    const updated = await commitConductorTurn(service, session, {
      ...parsed,
      insights: cleanInsights,
    });

    const latestTurn: OnboardingTurn | null =
      updated.turns[updated.turns.length - 1] ?? null;
    if (!latestTurn) {
      throw new Error('conductor_empty_state');
    }

    return reply(latestTurn, updated.turns.length, parsed.done);
  } catch (e) {
    if (e instanceof CrisisDetected) throw e;
    if (e instanceof RateLimitError || e instanceof QuestionChangedError) throw e;
    if (e instanceof SessionExpiredError) throw e;

    console.warn('[onboarding/next] conductor failed, using fallback', e instanceof Error ? e.name : 'invalid_output');

    const exclude = session.turns
      .map((t) => t.question.id)
      .filter((id) => id.startsWith('fb-'));
    const fallback = closing ?? buildFallbackOpenTextQuestion(turnNumber - 1, exclude);
    const updated = await commitFallbackTurn(service, session, fallback);

    // A new fallback still needs an answer; never finish on an unanswered card.
    return reply(updated.turns[updated.turns.length - 1], updated.turns.length, false);
  } finally {
    try {
      await service.rpc('reconcile_rate_limit', {
        p_user_id: user.id,
        p_day: today,
        p_actual_input: actualInput,
        p_actual_output: actualOutput,
        p_estimated_input: estInput,
        p_estimated_output: estOutput,
        p_actual_cost_cents: actualCost,
        p_estimated_cost_cents: estCostCents,
      });
    } catch (e) {
      console.warn('[onboarding/next] reconcile failed', e);
    }
  }
});
