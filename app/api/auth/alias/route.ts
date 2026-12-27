import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { withErrorHandler } from '@/lib/api/with-error-handler';
import { emailForAlias } from '@/lib/auth/login-alias';
import { isSameOrigin } from '@/lib/auth/request-origin';

export const runtime = 'nodejs';

const AliasSchema = z.object({
  name: z.string().trim().min(1).max(64),
  password: z.string().min(1).max(256),
});

const refuse = (error: string, status: number) => Response.json({ ok: false, error }, { status });

/**
 * POST /api/auth/alias
 *
 * Signs in with a short name. Every refusal reads the same, and the address
 * never goes back in an answer or into a log.
 */
export const POST = withErrorHandler(async (req) => {
  if (!isSameOrigin(req)) return refuse('origin', 403);
  const body = AliasSchema.safeParse(await req.json().catch(() => null));
  const email = body.success ? emailForAlias(body.data.name) : null;
  if (!body.success || !email) return refuse('invalid_credentials', 401);

  const { error } = await (await createClient()).auth.signInWithPassword({ email, password: body.data.password });
  if (!error) return { signedIn: true };
  if (error.status === 429) return refuse('over_request_rate_limit', 429);
  if (!error.status || error.status >= 500) return refuse('unavailable', 503);
  return refuse('invalid_credentials', 401);
});
