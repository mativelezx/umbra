import { z } from 'zod';
import { createClient, createServiceClient } from '@/lib/supabase/server';
import { isSameOrigin, requestOrigin } from '@/lib/auth/request-origin';
import { EmailConfigError, sendPasswordRecoveryEmail } from '@/lib/email/resend';

export const runtime = 'nodejs';

const RecoverySchema = z.object({
  email: z.string().trim().email().max(254),
});

// Per-IP sliding window to prevent recovery abuse and protect SMTP quotas.
const WINDOW_MS = 15 * 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 10;
const ipHits = new Map<string, number[]>();

function allowRecovery(req: Request): boolean {
  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip')?.trim() ||
    'local';
  const now = Date.now();
  const recent = (ipHits.get(ip) ?? []).filter((ts) => now - ts < WINDOW_MS);
  if (recent.length >= MAX_REQUESTS_PER_WINDOW) {
    ipHits.set(ip, recent);
    return false;
  }
  recent.push(now);
  ipHits.set(ip, recent);
  return true;
}

/**
 * POST /api/auth/recovery
 *
 * Generates a one-time recovery link with Supabase Auth and delivers it with
 * Umbra's branded Resend template. If Resend is restricted to a test recipient
 * or unconfigured for the requested mailbox, falls back to Supabase's built-in
 * recovery mailer so password reset keeps working in every environment.
 *
 * Never reveals whether an email address is registered.
 */
export async function POST(req: Request): Promise<Response> {
  if (!isSameOrigin(req)) {
    return Response.json({ ok: false, error: 'origin' }, { status: 403 });
  }

  if (!allowRecovery(req)) {
    return Response.json({ ok: false, error: 'rate_limited' }, { status: 429 });
  }

  let body: z.infer<typeof RecoverySchema>;
  try {
    body = RecoverySchema.parse(await req.json());
  } catch {
    return Response.json({ ok: false, error: 'validation' }, { status: 400 });
  }

  const origin = requestOrigin(req);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || origin;
  const redirectTo = `${origin}/auth/callback?next=/reset-password`;
  const email = body.email.toLowerCase();

  try {
    const service = createServiceClient();
    const { data, error } = await service.auth.admin.generateLink({
      type: 'recovery',
      email,
      options: { redirectTo },
    });

    if (error) {
      // Unknown account: behave identically to a real send (anti-enumeration).
      const code = (error as { code?: string }).code ?? '';
      const msg = error.message?.toLowerCase() ?? '';
      if (code === 'user_not_found' || msg.includes('not found') || msg.includes('unable to find')) {
        return Response.json({ ok: true, sent: true });
      }
      // For any other admin error, fall back to the standard Supabase recovery call.
      const fallback = await (await createClient()).auth.resetPasswordForEmail(email, { redirectTo });
      if (fallback.error) {
        return Response.json({ ok: false, error: 'recovery_unavailable' }, { status: 503 });
      }
      return Response.json({ ok: true, sent: true });
    }

    const hashedToken = data?.properties?.hashed_token;
    const actionUrl = hashedToken
      ? `${origin}/auth/callback?token_hash=${encodeURIComponent(hashedToken)}&type=recovery&next=%2Freset-password`
      : data?.properties?.action_link;

    if (!actionUrl) {
      return Response.json({ ok: false, error: 'recovery_unavailable' }, { status: 503 });
    }

    try {
      await sendPasswordRecoveryEmail({ to: email, actionUrl, siteUrl });
      return Response.json({ ok: true, sent: true, provider: 'resend' });
    } catch (err) {
      if (err instanceof EmailConfigError) {
        // Resend is in sandbox or missing config for this mailbox: fall back to Supabase Auth SMTP.
        const fallback = await (await createClient()).auth.resetPasswordForEmail(email, { redirectTo });
        if (!fallback.error) {
          return Response.json({ ok: true, sent: true, provider: 'supabase' });
        }
      }
      return Response.json({ ok: false, error: 'recovery_unavailable' }, { status: 503 });
    }
  } catch {
    return Response.json({ ok: false, error: 'recovery_unavailable' }, { status: 503 });
  }
}
