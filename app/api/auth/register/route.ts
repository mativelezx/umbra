import { after } from 'next/server';
import { z } from 'zod';
import { createClient, createServiceClient } from '@/lib/supabase/server';
import { isSameOrigin, requestOrigin } from '@/lib/auth/request-origin';
import { sendWelcomeForNewAccount } from '@/lib/email/welcome';

export const runtime = 'nodejs';

const RegisterSchema = z.object({
  name: z.string().trim().max(120).optional(),
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(256),
});

// Per-IP sliding window to prevent abuse without blocking live demos.
const WINDOW_MS = 15 * 60 * 1000;
const MAX_SIGNUPS_PER_WINDOW = 10;
const ipHits = new Map<string, number[]>();

function allowSignup(req: Request): boolean {
  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip')?.trim() ||
    'local';
  const now = Date.now();
  const recent = (ipHits.get(ip) ?? []).filter((ts) => now - ts < WINDOW_MS);
  if (recent.length >= MAX_SIGNUPS_PER_WINDOW) {
    ipHits.set(ip, recent);
    return false;
  }
  recent.push(now);
  ipHits.set(ip, recent);
  return true;
}

/**
 * POST /api/auth/register
 *
 * Creates an account via the server admin API (avoiding Supabase's 2/hr
 * built-in SMTP rate limit), opens the user's session immediately so they can
 * proceed to /consent and /onboarding without dead-ending on confirmation mail,
 * and sends Umbra's branded welcome email via Resend in the background.
 */
export async function POST(req: Request): Promise<Response> {
  if (!isSameOrigin(req)) {
    return Response.json({ ok: false, error: 'origin' }, { status: 403 });
  }

  let body: z.infer<typeof RegisterSchema>;
  try {
    body = RegisterSchema.parse(await req.json());
  } catch (e) {
    const tooShort =
      e instanceof z.ZodError &&
      e.issues.some((issue) => issue.path[0] === 'password' && issue.code === 'too_small');
    return Response.json(
      { ok: false, error: tooShort ? 'weak_password' : 'validation' },
      { status: 400 },
    );
  }

  if (!allowSignup(req)) {
    return Response.json({ ok: false, error: 'over_request_rate_limit' }, { status: 429 });
  }

  const email = body.email.toLowerCase();
  const fullName = body.name?.trim() || null;
  const service = createServiceClient();

  const { data: created, error: createError } = await service.auth.admin.createUser({
    email,
    password: body.password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });

  if (createError || !created?.user) {
    const code = (createError as { code?: string } | null)?.code ?? '';
    const msg = createError?.message?.toLowerCase() ?? '';
    if (code === 'email_exists' || code === 'user_already_exists' || msg.includes('already been registered') || msg.includes('already exists')) {
      return Response.json({ ok: false, error: 'user_already_exists' }, { status: 409 });
    }
    if (code === 'email_address_invalid' || msg.includes('invalid') && msg.includes('email')) {
      return Response.json({ ok: false, error: 'email_address_invalid' }, { status: 400 });
    }
    if (code === 'weak_password') {
      return Response.json({ ok: false, error: 'weak_password' }, { status: 400 });
    }
    return Response.json({ ok: false, error: 'register_failed' }, { status: 503 });
  }

  const supabase = await createClient();
  const { error: signInError } = await supabase.auth.signInWithPassword({
    email,
    password: body.password,
  });

  if (signInError) {
    return Response.json({ ok: false, error: 'session_init_failed' }, { status: 503 });
  }

  const origin = requestOrigin(req);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || origin;
  const newUser = created.user;
  after(async () => {
    try {
      await sendWelcomeForNewAccount(newUser, siteUrl);
    } catch {
      // Optional welcome mail must never break account registration.
    }
  });

  return Response.json({ ok: true, registered: true });
}
