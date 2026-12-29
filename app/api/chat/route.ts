import { z } from 'zod';
import { createEdgeClient, createEdgeServiceClient } from '@/lib/supabase/edge';
import { CrisisDetected, RateLimitError, SessionExpiredError } from '@/lib/errors';
import { citeableSources, personalContext } from '@/lib/profile/context';
import { AttributionError, checkChatDraft } from '@/lib/chat/grounding';
import { basisMark, replyForHistory, unlinkedReply } from '@/lib/chat/attribution';
import { quotaLeft } from '@/lib/chat/quota';
import { reviewInput } from '@/lib/chat/review';
import { claudeStream, getModelId } from '@/lib/claude/client';
import { costUsdCents } from '@/lib/claude/pricing';
import { buildChatSystemPrompt, buildRewriteNote } from '@/lib/prompts/chat-context';
import { computeHash, CURRENT_PEPPER_VERSION } from '@/lib/security/peppers';
import { crisisResources } from '@/lib/chat/crisis-resources';
import type { PersonalContext, PsychologicalProfile } from '@/types';

// Nontrivial provider calls can exceed Edge's 25-second first-response limit.
export const runtime = 'nodejs';
export const maxDuration = 120;

const ChatInputSchema = z.object({
  conversationId: z.string().uuid().optional(),
  message: z.string().trim().min(1).max(2000),
  useContext: z.boolean().default(true),
  /**
   * Ask the same question again to compare both answers. The profile may
   * still apply, but the previous exchange must not influence the new one.
   */
  fresh: z.boolean().default(false),
  profileVersion: z.string().datetime({ offset: true }).optional(),
  /**
   * Autonomy dial — controls how assertive Umbra should be during
   * this turn. See lib/prompts/chat-context.ts ChatAutonomyMode.
   * Default 'guide' matches the previous behavior, so existing clients
   * keep working without change. Fase 3.6 del IMPLEMENTATION_PLAN.md.
   */
  mode: z.enum(['mirror', 'guide', 'challenge']).optional(),
});

const DAILY_TOKEN_CAP = Number(process.env.DAILY_TOKEN_CAP ?? 15000);
const DAILY_COST_CAP_CENTS = Number(process.env.DAILY_COST_CAP_CENTS ?? 200);
const SESSION_IDLE_MS = 45 * 60 * 1000; // 45 minutes

export async function POST(req: Request) {
  const response = new Response();
  const supabase = createEdgeClient(req, response);

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return Response.json({ ok: false, error: 'session_expired' }, { status: 401 });
  }

  let body;
  try {
    body = ChatInputSchema.parse(await req.json());
  } catch (e) {
    return Response.json(
      { ok: false, error: 'validation', issues: e instanceof z.ZodError ? e.issues : [] },
      { status: 400 },
    );
  }

  // Keep the existing acceptance criterion: any recorded version for this user.
  const { data: consent, error: consentError } = await supabase
    .from('consent_records').select('id').eq('user_id', user.id).limit(1).maybeSingle();
  if (consentError) {
    return Response.json({ ok: false, error: 'consent_unavailable' }, { status: 503 });
  }
  if (!consent) {
    return Response.json({ ok: false, error: 'consent_required' }, { status: 403 });
  }

  const service = createEdgeServiceClient();

  // Fetch profile for system prompt
  const { data: profileRow, error: profileError } = !body.useContext ? { data: null, error: null } : await supabase
    .from('psychological_profiles')
    .select('*')
    .eq('user_id', user.id)
    .eq('version', 1)
    .maybeSingle();

  if (profileError) return Response.json({ ok: false, error: 'storage_unavailable' }, { status: 503 });
  if (body.useContext && body.profileVersion && profileRow?.updated_at !== body.profileVersion) {
    return Response.json({ ok: false, error: 'profile_changed' }, { status: 409 });
  }
  const profile: PsychologicalProfile | null = profileRow
    ? {
        id: profileRow.id,
        userId: profileRow.user_id,
        bigFive: {
          openness: profileRow.openness ?? 50,
          conscientiousness: profileRow.conscientiousness ?? 50,
          extraversion: profileRow.extraversion ?? 50,
          agreeableness: profileRow.agreeableness ?? 50,
          neuroticism: profileRow.neuroticism ?? 50,
        },
        jungFunctions: profileRow.jung_functions ?? {
          Se: 50,
          Si: 50,
          Ne: 50,
          Ni: 50,
          Te: 50,
          Ti: 50,
          Fe: 50,
          Fi: 50,
        },
        archetype: profileRow.archetype,
        archetypeSecondary: profileRow.archetype_secondary ?? '',
        analysisRaw: profileRow.analysis_raw ?? undefined,
        inputMode: profileRow.input_mode,
        inputTexts: profileRow.input_texts ?? [],
        createdAt: profileRow.created_at,
        updatedAt: profileRow.updated_at,
      }
    : null;


  const context = profile ? personalContext(profile) : null;
  const structured = context && citeableSources(context).length > 0 ? context : null;
  const cutoff = profile?.updatedAt ?? '1970-01-01T00:00:00Z';

  // Fetch or create conversation
  let conversationId = body.conversationId;
  let lastActivityAt: Date | null = null;
  let priorAssistantTurn: string | undefined;

  if (conversationId) {
    const { data: conv } = await supabase
      .from('conversations')
      .select('id, last_activity_at, user_id')
      .eq('id', conversationId)
      .eq('user_id', user.id)
      .maybeSingle();

    if (!conv) {
      return Response.json({ ok: false, error: 'not_found' }, { status: 404 });
    }
    lastActivityAt = new Date(conv.last_activity_at);

    // Session timeout check
    if (Date.now() - lastActivityAt.getTime() > SESSION_IDLE_MS) {
      return Response.json(
        { ok: false, error: 'conversation_closed' },
        { status: 409 },
      );
    }

    // Fetch last assistant turn for classifier context
    const { data: lastMsg } = !body.useContext || context?.interview === 'unavailable' ? { data: null } : await supabase
      .from('messages')
      .select('content')
      .eq('conversation_id', conversationId)
      .eq('role', 'assistant')
      .gte('created_at', cutoff)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    priorAssistantTurn = lastMsg?.content ? replyForHistory(lastMsg.content, cutoff) ?? undefined : undefined;
  } else {
    // Load the live context on each turn, never duplicate sources in a conversation.
    const { data: conv, error: convError } = await supabase
      .from('conversations')
      .insert({
        user_id: user.id,
        profile_snapshot: null,
        last_activity_at: new Date().toISOString(),
      })
      .select('id')
      .single();

    if (convError || !conv) {
      return Response.json({ ok: false, error: 'db_error' }, { status: 500 });
    }
    conversationId = conv.id;
  }

  // === STAGE 1 + 2: Crisis safety pipeline ===
  try {
    await reviewInput(service, user.id, {
      message: body.message,
      priorAssistantTurn,
    });
  } catch (e) {
    if (e instanceof RateLimitError) return Response.json({ ok: false, error: 'rate_limited' }, { status: 429 });
    if (e instanceof CrisisDetected) {
      // Log crisis event with hashed payload
      const userHash = await computeHash('crisis', user.id);
      const messageHash = await computeHash('crisis', body.message);
      await service.from('crisis_events').insert({
        user_hash: userHash,
        pepper_version: CURRENT_PEPPER_VERSION,
        severity: e.severity,
        regex_hits: e.hits,
        message_hash: messageHash,
      });

      return Response.json(
        {
          ok: false,
          error: 'crisis',
          severity: e.severity,
          resources: crisisResources(),
          message:
            e.severity === 'classifier_error'
              ? 'No pudimos verificar tu mensaje. Por tu seguridad, mostramos recursos.'
              : undefined,
        },
        { status: 451 },
      );
    }
    if (e instanceof Error && e.message === 'storage_unavailable') return Response.json({ ok: false, error: 'storage_unavailable' }, { status: 503 });
    console.error('[chat] unexpected pipeline error', e);
    return Response.json({ ok: false, error: 'internal' }, { status: 500 });
  }

  // A revision retires the old conversation as a source for generation.
  // The owner can still read it. Isolated turns receive neither history nor profile.
  const { data: history, error: historyError } = !body.useContext || body.fresh || context?.interview === 'unavailable'
    ? { data: [], error: null } : await supabase
      .from('messages')
      .select('role, content')
      .eq('conversation_id', conversationId)
      .gte('created_at', cutoff)
      .order('created_at', { ascending: false })
      .limit(10);
  if (historyError) return Response.json({ ok: false, error: 'storage_unavailable' }, { status: 503 });
  const recent = (history ?? []).slice().reverse().flatMap(m => {
    const content = m.role === 'assistant' ? replyForHistory(m.content, cutoff) : m.content;
    return content === null ? [] : [{ role: m.role, content }];
  });
  const comparison = body.fresh && body.useContext;
  const system = buildChatSystemPrompt(profile, body.mode ?? 'guide', !body.useContext, comparison);
  const fullPrompt = JSON.stringify({ history: recent, message: body.message });

  // === STAGE 3: Rate limit check (atomic) ===
  const today = new Date().toISOString().slice(0, 10);
  const model = getModelId();
  const estOutput = 1024;
  // Each draft reserves its own share of the daily allowance before it is written.
  // Until the provider reports the usage, the reservation counts as spent.
  const drafts: { estInput: number; estCostCents: number; input: number; output: number }[] = [];
  const userId = user.id;
  async function reserve(instructions: string) {
    const estInput = Math.ceil((instructions.length + fullPrompt.length) / 3) + 120;
    const estCostCents = costUsdCents(model, estInput, estOutput);
    const { data: charge, error } = await service.rpc('charge_rate_limit', {
      p_user_id: userId,
      p_day: today,
      p_est_input: estInput,
      p_est_output: estOutput,
      p_est_cost_cents: estCostCents,
      p_daily_token_cap: DAILY_TOKEN_CAP,
      p_daily_cost_cap_cents: DAILY_COST_CAP_CENTS,
    });
    if (error) return null;
    const row = Array.isArray(charge) ? charge[0] : charge;
    if (row?.allowed) drafts.push({ estInput, estCostCents, input: estInput, output: estOutput });
    return row;
  }

  const chargeRow = await reserve(system);
  if (chargeRow === null) return Response.json({ ok: false, error: 'storage_unavailable' }, { status: 503 });
  if (!chargeRow?.allowed) {
    return Response.json({ ok: false, error: 'rate_limited' }, { status: 429 });
  }

  // Persist user message immediately
  const { error: writeError } = await service.from('messages').insert({
    conversation_id: conversationId,
    role: 'user',
    content: body.message,
  });

  // === STAGE 4: Stream Claude response ===
  const encoder = new TextEncoder();
  let fullText = '';
  let assistantPersisted = false;

  async function persistAssistantMessage() {
    if (assistantPersisted) return;
    if (fullText.length === 0) return;
    const { error: insertErr } = await service.from('messages').insert({
      conversation_id: conversationId,
      role: 'assistant',
      content: fullText,
    });
    if (insertErr) {
      throw new Error('assistant_write_failed');
    }
    assistantPersisted = true;
  }

  async function bumpActivity() {
    const { error: updErr } = await service
      .from('conversations')
      .update({ last_activity_at: new Date().toISOString() })
      .eq('id', conversationId);
    if (updErr) console.error('[chat] activity bump failed', updErr);
  }

  const stream = new ReadableStream({
    async start(controller) {
      async function write(instructions: string) {
        const draft = drafts[drafts.length - 1];
        let completed = false;
        fullText = '';
        for await (const event of claudeStream({
          system: instructions,
          prompt: fullPrompt,
          temperature: 0.5,
          maxTokens: estOutput,
        })) {
          if (event.type === 'text') {
            fullText += event.text;
            if (!structured) controller.enqueue(
              encoder.encode(
                `data: ${JSON.stringify({ type: 'text', chunk: event.text })}\n\n`,
              ),
            );
          } else if (event.type === 'usage' || event.type === 'done') {
            if (event.type === 'done') completed = true;
            draft.input = event.inputTokens ?? draft.input;
            draft.output = event.outputTokens ?? draft.output;
          }
        }
        if (!completed || !fullText.trim()) throw new Error('incomplete');
      }

      function check(context: PersonalContext, retry = false) {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'status', step: 'checking' })}\n\n`));
        fullText = checkChatDraft(fullText, context, { hasHistory: recent.length > 0, comparison, retry });
      }

      // Send conversation ID first for client tracking
      controller.enqueue(
        encoder.encode(
          `data: ${JSON.stringify({ type: 'start', conversationId,
            quota: quotaLeft(chargeRow, { tokens: DAILY_TOKEN_CAP, cents: DAILY_COST_CAP_CENTS }) })}\n\n`,
        ),
      );

      try {
        if (writeError) {
          drafts[0].input = drafts[0].output = 0;
          throw new Error('user_write_failed');
        }
        if (comparison && !structured) {
          // An empty or withdrawn profile cannot support a comparison. Keep
          // the safety check and persistence, reconcile zero generation usage.
          drafts[0].input = drafts[0].output = 0;
          fullText = unlinkedReply();
        } else {
          await write(system);
        }
        if (structured) {
          try {
            check(structured);
          } catch (e) {
            if (!(e instanceof AttributionError)) throw e;
            // Nothing was shown yet. Ask for one new draft, under the same check. A second failure stops the turn.
            const instructions = system + buildRewriteNote(e.fault);
            if (!(await reserve(instructions))?.allowed) throw e;
            console.warn('[chat] draft rejected, writing it again', e.fault);
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'status', step: 'rewriting' })}\n\n`));
            await write(instructions);
            check(structured, true);
          }
          // A correction arriving during generation takes priority.
          const current = await supabase.from('psychological_profiles').select('updated_at')
            .eq('user_id', user.id).eq('id', structured.profileId).eq('version', 1).maybeSingle();
          if (current.error || current.data?.updated_at !== structured.updatedAt) throw new Error('profile_changed');
        } else if (!body.useContext) {
          const mark = basisMark('isolated');
          fullText += mark;
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'text', chunk: mark })}\n\n`));
        }
        await persistAssistantMessage();
        if (structured || comparison) {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'text', chunk: fullText })}\n\n`));
        }
        await bumpActivity();

        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ type: 'done' })}\n\n`),
        );
      } catch (e) {
        const message = e instanceof AttributionError ? 'invalid_attribution'
          : e instanceof Error && e.message === 'profile_changed' ? 'profile_changed' : 'stream_error';
        console.error('[chat] stream error', message, e instanceof AttributionError ? e.fault : '');
        // An incomplete answer must not reappear as a normal message when the
        // conversation is reopened. The user's message is already preserved.
        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({
              type: 'error',
              message,
              partial: assistantPersisted,
            })}\n\n`,
          ),
        );
      } finally {
        controller.close();
        try {
          const total = (pick: (draft: (typeof drafts)[number]) => number) => drafts.reduce((sum, draft) => sum + pick(draft), 0);
          await service.rpc('reconcile_rate_limit', {
            p_user_id: user.id,
            p_day: today,
            p_actual_input: total(draft => draft.input),
            p_actual_output: total(draft => draft.output),
            p_estimated_input: total(draft => draft.estInput),
            p_estimated_output: estOutput * drafts.length,
            p_actual_cost_cents: total(draft => costUsdCents(model, draft.input, draft.output)),
            p_estimated_cost_cents: total(draft => draft.estCostCents),
          });
        } catch (e) {
          console.warn('[chat] reconcile failed', e);
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  });
}
