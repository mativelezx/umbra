import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@/lib/i18n/dict';
import { authErrorKey } from './auth-error-key';

const signIn = vi.hoisted(() => vi.fn());
vi.mock('@/lib/supabase/server', () => ({ createClient: async () => ({ auth: { signInWithPassword: signIn } }) }));
import { POST } from '@/app/api/auth/alias/route';

afterEach(() => vi.unstubAllEnvs());
const enter = (body: unknown, origin = 'http://localhost') => POST(new Request('http://localhost/api/auth/alias', {
  method: 'POST', headers: { origin, host: 'localhost' }, body: typeof body === 'string' ? body : JSON.stringify(body),
}));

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

  it('every message exists in Spanish and none repeats the provider text or the address behind a short name', async () => {
    for (const code of ['email_not_confirmed', 'invalid_credentials', 'user_already_exists', 'weak_password', 'email_address_invalid', 'over_request_rate_limit']) {
      const key = authErrorKey({ code }, 'auth.register_failed');
      expect(t(key)).not.toBe(key);
    }
    for (const key of ['auth.offline', 'auth.register_failed', 'auth.login_failed']) expect(t(key)).not.toBe(key);

    const aliases = '{"Lucía":"lucia@example.com"}';
    vi.stubEnv('UMBRA_LOGIN_ALIASES', aliases);
    signIn.mockResolvedValue({ error: null });
    for (const name of ['lucia', '  LUCÍA ']) expect(await (await enter({ name, password: 'clave' })).json()).toEqual({ ok: true, data: { signedIn: true } });
    expect(signIn).toHaveBeenLastCalledWith({ email: 'lucia@example.com', password: 'clave' });
    signIn.mockClear();
    expect((await enter({ name: 'lucia', password: 'clave' }, 'https://foreign.example')).status).toBe(403);

    // An unknown name, a missing or broken setting and a wrong password must be
    // impossible to tell apart.
    const same = async (response: Response) => {
      expect([response.status, await response.json()]).toEqual([401, { ok: false, error: 'invalid_credentials' }]);
    };
    for (const body of [{ name: 'bruno', password: 'x' }, { name: '__proto__', password: 'x' }, { name: 'lucia' }, 'not json']) await same(await enter(body));
    for (const setting of [undefined, '', '{"lucia":', '{"lucia":"sin arroba"}', '["lucia@example.com"]']) {
      vi.stubEnv('UMBRA_LOGIN_ALIASES', setting);
      await same(await enter({ name: 'lucia', password: 'x' }));
    }
    expect(signIn).not.toHaveBeenCalled();
    vi.stubEnv('UMBRA_LOGIN_ALIASES', aliases);
    for (const code of ['invalid_credentials', 'email_not_confirmed']) {
      signIn.mockResolvedValue({ error: { status: 400, code, message: 'Provider text about lucia@example.com' } });
      await same(await enter({ name: 'lucia', password: 'x' }));
    }

    const shown = async () => {
      const response = await enter({ name: 'lucia', password: 'x' });
      return authErrorKey({ code: (await response.json()).error, status: response.status }, 'auth.login_failed');
    };
    signIn.mockResolvedValue({ error: { status: 429, code: 'over_request_rate_limit' } });
    expect(await shown()).toBe('auth.too_many_attempts');
    signIn.mockResolvedValue({ error: { status: 0, name: 'AuthRetryableFetchError' } });
    expect(await shown()).toBe('auth.login_failed');
  });
});
