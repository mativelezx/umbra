import { createClient, createServiceClient } from '@/lib/supabase/server';
import { withErrorHandler } from '@/lib/api/with-error-handler';
import { SessionExpiredError } from '@/lib/errors';
import { canRestart } from '@/lib/account/restart';
import { isSameOrigin } from '@/lib/auth/request-origin';
import { computeHash } from '@/lib/security/peppers';

export const runtime = 'nodejs';

/** Rows of one person, in the order the foreign keys allow: the reading, the
 * activities and the letter point to the profile without a cascade. Messages
 * and evidence go with their conversation and their profile. */
const OWNED = [
  'narratives', 'development_plans', 'future_letters', 'conversations',
  'psychological_profiles', 'onboarding_sessions', 'usability_responses',
] as const;

/**
 * POST /api/account/restart
 *
 * Leaves the demonstration account as if it had just signed up. It keeps the
 * sign-in, the name asked at registration, the daily usage (`rate_limits` is a
 * spending brake) and the security records (`crisis_events`,
 * `delete_confirmations`), which expire on their own.
 */
export const POST = withErrorHandler(async (req) => {
  if (!isSameOrigin(req)) return Response.json({ ok: false, error: 'origin' }, { status: 403 });
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new SessionExpiredError();
  if (!canRestart(user.email)) return Response.json({ ok: false, error: 'forbidden' }, { status: 403 });

  const service = createServiceClient();
  const assertOk = (label: string, { error }: { error: { message: string } | null }) => {
    if (error) throw new Error(`${label}: ${error.message}`);
  };
  try {
    for (const table of OWNED) {
      assertOk(table, await service.from(table).delete().eq('user_id', user.id));
    }
    // This copy has no user_id, only a hash, and the consent behind it goes too.
    const researchHash = await computeHash('research', user.id);
    assertOk('research_dataset', await service.from('research_dataset').delete().eq('user_hash', researchHash));
    assertOk('profiles', await service.from('profiles').update({
      onboarding_completed: false, research_opt_in: false, updated_at: new Date().toISOString(),
    }).eq('id', user.id));
    // Last on purpose. Every step can be repeated, so a failure above leaves an
    // account that still opens and still offers to start over.
    assertOk('consent_records', await service.from('consent_records').delete().eq('user_id', user.id));
  } catch (e) {
    console.error('[account/restart] failed', e);
    return Response.json({ ok: false, error: 'restart_failed' }, { status: 500 });
  }
  return { restarted: true };
});
