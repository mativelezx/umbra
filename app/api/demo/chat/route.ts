import { z } from 'zod';
import { isSameOrigin } from '@/lib/auth/request-origin';
import { basisMark, replyForHistory, unlinkedReply } from '@/lib/chat/attribution';
import { crisisResources } from '@/lib/chat/crisis-resources';
import { AttributionError, checkChatDraft } from '@/lib/chat/grounding';
import { runSafetyPipeline } from '@/lib/chat/pipeline';
import { claudeStream } from '@/lib/claude/client';
import { sampleProfile } from '@/lib/demo/interior';
import { CrisisDetected } from '@/lib/errors';
import { citeableSources, personalContext } from '@/lib/profile/context';
import { buildChatSystemPrompt, buildRewriteNote } from '@/lib/prompts/chat-context';
import type { PersonalContext } from '@/types';

export const runtime = 'nodejs';
export const maxDuration = 120;

const DemoChatInputSchema = z.object({
  message: z.string().trim().min(1).max(2000),
  useContext: z.boolean().default(true),
  fresh: z.boolean().default(false),
  mode: z.enum(['mirror', 'guide', 'challenge']).default('guide'),
  review: z.enum(['unreviewed', 'explore', 'known', 'dismissed']).default('unreviewed'),
  profileVersion: z.string().datetime({ offset: true }).optional(),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(12000),
      }),
    )
    .max(10)
    .default([]),
});

// Lightweight per-IP sliding window to protect live demo AI spend without blocking a live presentation.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 30;
const ipHits = new Map<string, number[]>();

function checkIpLimit(req: Request): boolean {
  const forwarded = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  const ip = forwarded || req.headers.get('x-real-ip')?.trim() || 'local';
  const now = Date.now();
  const recent = (ipHits.get(ip) ?? []).filter((ts) => now - ts < WINDOW_MS);
  if (recent.length >= MAX_REQUESTS_PER_WINDOW) {
    ipHits.set(ip, recent);
    return false;
  }
  recent.push(now);
  ipHits.set(ip, recent);
  if (ipHits.size > 500) {
    for (const [key, times] of ipHits) {
      if (times.every((ts) => now - ts >= WINDOW_MS)) ipHits.delete(key);
    }
  }
  return true;
}

export async function POST(req: Request): Promise<Response> {
  if (!isSameOrigin(req)) {
    return Response.json({ ok: false, error: 'origin' }, { status: 403 });
  }

  let body: z.infer<typeof DemoChatInputSchema>;
  try {
    body = DemoChatInputSchema.parse(await req.json());
  } catch (e) {
    return Response.json(
      { ok: false, error: 'validation', issues: e instanceof z.ZodError ? e.issues : [] },
      { status: 400 },
    );
  }

  if (!process.env.ANTHROPIC_API_KEY?.trim()) {
    return Response.json({ ok: false, error: 'ai_unavailable' }, { status: 503 });
  }

  if (!checkIpLimit(req)) {
    return Response.json({ ok: false, error: 'rate_limited' }, { status: 429 });
  }

  // Build Ana's fictional profile strictly on the server so no client payload can inject fake profile sources.
  const profile = sampleProfile(body.review);
  if (body.profileVersion) {
    const requested = Date.parse(body.profileVersion);
    const base = Date.parse(profile.updatedAt);
    if (Number.isFinite(requested) && Math.abs(requested - base) < 24 * 60 * 60 * 1000) {
      profile.updatedAt = new Date(requested).toISOString();
    }
  }
  const activeProfile = body.useContext ? profile : null;
  const context = activeProfile ? personalContext(activeProfile) : null;
  const structured = context && citeableSources(context).length > 0 ? context : null;
  const cutoff = activeProfile?.updatedAt ?? '1970-01-01T00:00:00Z';

  const recent =
    !body.useContext || body.fresh || context?.interview === 'unavailable'
      ? []
      : body.history.slice(-10).flatMap((m) => {
          const content = m.role === 'assistant' ? replyForHistory(m.content, cutoff) : m.content;
          return content === null ? [] : [{ role: m.role, content }];
        });

  const priorAssistantTurn = recent
    .slice()
    .reverse()
    .find((m) => m.role === 'assistant')?.content;

  // Fail-closed crisis safety pipeline on every live demo message.
  try {
    await runSafetyPipeline({
      message: body.message,
      priorAssistantTurn,
      sampleRate: 1,
    });
  } catch (e) {
    if (e instanceof CrisisDetected) {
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
    return Response.json({ ok: false, error: 'ai_unavailable' }, { status: 503 });
  }

  const comparison = body.fresh && body.useContext;
  const system = buildChatSystemPrompt(activeProfile, body.mode, !body.useContext, comparison);
  const fullPrompt = JSON.stringify({ history: recent, message: body.message });
  const encoder = new TextEncoder();
  let fullText = '';

  const stream = new ReadableStream({
    async start(controller) {
      async function write(instructions: string) {
        let completed = false;
        fullText = '';
        for await (const event of claudeStream({
          system: instructions,
          prompt: fullPrompt,
          temperature: 0.5,
          maxTokens: 1024,
        })) {
          if (event.type === 'text') {
            fullText += event.text;
            if (!structured) {
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'text', chunk: event.text })}\n\n`));
            }
          } else if (event.type === 'done') {
            completed = true;
          }
        }
        if (!completed || !fullText.trim()) throw new Error('incomplete');
      }

      function check(ctx: PersonalContext, retry = false) {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'status', step: 'checking' })}\n\n`));
        fullText = checkChatDraft(fullText, ctx, { hasHistory: recent.length > 0, comparison, retry });
      }

      controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'start', mode: 'live' })}\n\n`));

      try {
        if (comparison && !structured) {
          fullText = unlinkedReply();
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'text', chunk: fullText })}\n\n`));
        } else {
          await write(system);
        }
        if (structured) {
          try {
            check(structured);
          } catch (e) {
            if (!(e instanceof AttributionError)) throw e;
            const instructions = system + buildRewriteNote(e.fault);
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'status', step: 'rewriting' })}\n\n`));
            await write(instructions);
            check(structured, true);
          }
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'text', chunk: fullText })}\n\n`));
        } else if (!body.useContext) {
          const mark = basisMark('isolated');
          fullText += mark;
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'text', chunk: mark })}\n\n`));
        }
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'done' })}\n\n`));
      } catch (e) {
        const message = e instanceof AttributionError ? 'invalid_attribution' : 'stream_error';
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'error', message })}\n\n`));
      } finally {
        controller.close();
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
