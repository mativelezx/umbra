/** Supabase answers in English and with internal codes. The screens only show
 * messages from the dictionary, chosen by the reason of the failure. */
export type AuthFailure = { code?: string; status?: number; name?: string; message?: string };

const byCode: Record<string, string> = {
  email_not_confirmed: 'auth.email_not_confirmed',
  invalid_credentials: 'auth.invalid_credentials',
  user_already_exists: 'auth.email_exists',
  email_exists: 'auth.email_exists',
  weak_password: 'auth.password_rejected',
  email_address_invalid: 'auth.email_invalid',
  over_email_send_rate_limit: 'auth.too_many_attempts',
  over_request_rate_limit: 'auth.too_many_attempts',
};

export function authErrorKey(failure: AuthFailure, fallback: string): string {
  if (failure.code && byCode[failure.code]) return byCode[failure.code];
  if (failure.status === 429) return 'auth.too_many_attempts';
  const text = failure.message ?? '';
  if (/email not confirmed/i.test(text)) return 'auth.email_not_confirmed';
  if (/already (been )?registered|already exists/i.test(text)) return 'auth.email_exists';
  if (/invalid login credentials/i.test(text)) return 'auth.invalid_credentials';
  if (failure.name === 'AuthRetryableFetchError' || failure.status === 0 || /failed to fetch|network|load failed/i.test(text)) return 'auth.offline';
  return fallback;
}
