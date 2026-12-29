import { afterEach, describe, expect, it, vi } from 'vitest';
import { defenseLogin, isDefenseAccount } from './defense-accounts';
import { emailForAlias } from './login-alias';
import { POST } from '@/app/api/auth/alias/route';

const auth = vi.hoisted(() => ({ signInWithPassword: vi.fn() }));
vi.mock('@/lib/supabase/server', () => ({ createClient: () => ({ auth }) }));
const live = 'umbra-presentacion-abcdefgh1234@test.local';
const rehearsal = 'umbra-ensayo-123456abcdef@test.local';
const submit = (presentation?: boolean) => POST(new Request('http://localhost/api/auth/alias', {
  method: 'POST', headers: { origin: 'http://localhost', host: 'localhost' },
  body: JSON.stringify({ name: 'matiasvelez', password: 'test-value', presentation }),
}));
afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks(); });

describe('authenticated presentation', () => {
  it('keeps the existing aliases separate and uses ordinary Supabase authentication', async () => {
    vi.stubEnv('UMBRA_DEFENSE_ACCOUNTS', JSON.stringify({ live, rehearsal }));
    vi.stubEnv('UMBRA_LOGIN_ALIASES', JSON.stringify({ matiasvelez: 'ordinary@example.com' }));
    expect(defenseLogin(' MatiasVelez ')).toBe(live);
    expect(defenseLogin('someone')).toBeNull();
    expect(emailForAlias('matiasvelez')).toBe('ordinary@example.com');
    expect(isDefenseAccount(live)).toBe(true);
    expect(isDefenseAccount(rehearsal)).toBe(true);
    expect(isDefenseAccount('ordinary@example.com')).toBe(false);
    auth.signInWithPassword.mockResolvedValue({ error: null });
    const r = await submit(true);
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ ok:true, data:{ signedIn:true } });
    expect(auth.signInWithPassword).toHaveBeenLastCalledWith({ email: live, password: 'test-value' });
    await submit();
    expect(auth.signInWithPassword).toHaveBeenLastCalledWith({ email: 'ordinary@example.com', password: 'test-value' });
    auth.signInWithPassword.mockResolvedValue({ error: { status:400 } });
    expect((await submit(true)).status).toBe(401);
  });
  it.each([undefined, '', '{}', 'bad', '{"live":"user@example.com"}'])('denies unconfigured accounts', async setting => {
    vi.stubEnv('UMBRA_DEFENSE_ACCOUNTS', setting);
    expect(defenseLogin('matiasvelez')).toBeNull();
    expect(isDefenseAccount(undefined)).toBe(false);
    expect(isDefenseAccount(live)).toBe(false);
    expect((await submit(true)).status).toBe(401);
    expect(auth.signInWithPassword).not.toHaveBeenCalled();
  });
});
