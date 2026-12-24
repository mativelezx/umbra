import { describe, expect, it } from 'vitest';
import { t } from '@/lib/i18n/dict';
import { authErrorKey } from './auth-error-key';

describe('authErrorKey', () => {
  it.each([
    [{ code: 'user_already_exists', message: 'User already registered' }, 'auth.email_exists'],
    [{ message: 'User already registered' }, 'auth.email_exists'],
    [{ code: 'email_not_confirmed' }, 'auth.email_not_confirmed'],
    [{ message: 'Email not confirmed' }, 'auth.email_not_confirmed'],
    [{ code: 'invalid_credentials' }, 'auth.invalid_credentials'],
    [{ code: 'weak_password' }, 'auth.password_rejected'],
    [{ code: 'over_email_send_rate_limit', status: 429 }, 'auth.too_many_attempts'],
    [{ status: 429 }, 'auth.too_many_attempts'],
    [{ name: 'AuthRetryableFetchError', status: 0, message: 'Failed to fetch' }, 'auth.offline'],
    [{ code: 'unexpected_failure', message: 'Database error saving new user' }, 'auth.register_failed'],
  ])('%o', (failure, key) => {
    expect(authErrorKey(failure, 'auth.register_failed')).toBe(key);
  });

  it('every message exists in Spanish and none repeats the provider text', () => {
    for (const code of ['email_not_confirmed', 'invalid_credentials', 'user_already_exists', 'weak_password', 'email_address_invalid', 'over_request_rate_limit']) {
      const key = authErrorKey({ code }, 'auth.register_failed');
      expect(t(key)).not.toBe(key);
    }
    for (const key of ['auth.offline', 'auth.register_failed', 'auth.login_failed']) expect(t(key)).not.toBe(key);
  });
});
