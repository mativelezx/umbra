// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
const state = vi.hoisted(() => ({
  token: true, profile: true, authFails: true, purgeFails: false, authCalls: 0,
  expires: '2099-01-01', used: null as string | null, owner: 'user-a',
  email: 'Demo@example.com', failing: '', writes: [] as unknown[][],
}));
vi.mock('@/lib/security/peppers', () => ({ computeHash: async (kind: string) => `${kind}-hash` }));
vi.mock('@/lib/supabase/server', () => {
  function from(table: string) {
    let deleting = false;
    let write: unknown[] | null = null;
    const change = (kind: string) => { write = [kind, table]; state.writes.push(write); return query; };
    const query = {
      select() { return query; }, eq(key: string, value: unknown) { write?.push(key, value); return query; }, in() { return query; },
      maybeSingle() { return query; }, update() { return change('update'); }, delete() { deleting = true; return change('delete'); },
      then(resolve: (value: unknown) => unknown) {
        if (deleting && table === 'profiles') { state.profile = false; state.token = false; }
        if (deleting && table === 'delete_confirmations') state.token = false;
        if (write && table === state.failing) return Promise.resolve(resolve({ data: null, error: { message: 'fixture failure' } }));
        if (deleting && table === 'research_dataset' && state.purgeFails) return Promise.resolve(resolve({ data: null, error: { message: 'fixture failure' } }));
        const data = table === 'delete_confirmations' && !deleting ? state.token ? { id: 'token-a', user_id: state.owner, used_at: state.used, expires_at: state.expires } : null : [];
        return Promise.resolve(resolve({ data, error: null }));
      },
    };
    return query;
  }
  const client = { from, auth: {
    getUser: async () => ({ data: { user: { id: 'user-a', email: state.email } } }),
    admin: { deleteUser: async () => {
      state.authCalls++;
      if (state.authFails) return { error: { message: 'Auth unavailable' } };
      state.profile = false; state.token = false;
      return { error: null };
    } },
  } };
  return { createClient: async () => client, createServiceClient: () => client };
});
import { POST } from '@/app/api/account/delete/confirm/route';
import { POST as restart } from '@/app/api/account/restart/route';
function request(purgeResearch = false) { return new Request('http://localhost/api/account/delete/confirm', { method: 'POST', body: JSON.stringify({ token: 'fixture-token-123456', purgeResearch }) }); }
function again(origin = 'http://localhost') { return new Request('http://localhost/api/account/restart', { method: 'POST', headers: { origin, host: 'localhost' } }); }
afterEach(() => vi.unstubAllEnvs());
beforeEach(() => { Object.assign(state, { failing: '', writes: [], email: 'Demo@example.com', token: true, profile: true, authFails: true, purgeFails: false, authCalls: 0, expires: '2099-01-01', used: null, owner: 'user-a' }); });

it('preserves the confirmation and profile when Auth fails so the same link can retry, and lets a restart be repeated', async () => {
  expect((await POST(request())).status).toBe(500);
  expect(state.profile).toBe(true);
  expect(state.token).toBe(true);
  state.authFails = false;
  expect((await POST(request())).status).toBe(200);
  expect(state.token).toBe(false);
  expect(state.profile).toBe(false);

  // Starting over can also be repeated: the consent, which keeps the account
  // open, is the last thing to go.
  vi.stubEnv('UMBRA_RESTART_EMAIL', ' demo@example.com ');
  Object.assign(state, { writes: [], failing: 'psychological_profiles' });
  expect((await restart(again())).status).toBe(500);
  expect(state.writes.at(-1)).toEqual(['delete', 'psychological_profiles', 'user_id', 'user-a']);
  Object.assign(state, { writes: [], failing: '' });
  expect((await restart(again())).status).toBe(200);
  // Exactly these rows, each by the id of the session. The daily usage, the
  // security records and the sign-in are not on the list.
  expect(state.writes).toEqual([
    ...['narratives', 'development_plans', 'future_letters', 'conversations', 'psychological_profiles', 'onboarding_sessions', 'usability_responses']
      .map(table => ['delete', table, 'user_id', 'user-a']),
    ['delete', 'research_dataset', 'user_hash', 'research-hash'],
    ['update', 'profiles', 'id', 'user-a'],
    ['delete', 'consent_records', 'user_id', 'user-a'],
  ]);
  expect(state.authCalls).toBe(2);
});
it('does not delete Auth if requested research purge fails', async () => {
  state.purgeFails = true;
  const response = await POST(request(true));
  expect(response.status).toBe(500);
  expect(state.authCalls).toBe(0);
  expect(state.token).toBe(true);
});
it.each([['expired', 410], ['used', 409], ['other-owner', 403]] as const)('rejects a %s confirmation, or a restart nobody allowed, without deleting anything', async (kind, code) => {
  if (kind === 'expired') state.expires = '2020-01-01';
  if (kind === 'used') state.used = '2026-09-01';
  if (kind === 'other-owner') state.owner = 'user-b';
  expect((await POST(request())).status).toBe(code);
  expect(state.profile).toBe(true);
  expect(state.authCalls).toBe(0);

  // Nobody else can start over: without the setting, with it empty, with the
  // address of another account, or from another site.
  vi.stubEnv('UMBRA_RESTART_EMAIL', { expired: undefined, used: '  ', 'other-owner': 'someone@example.com' }[kind]);
  expect((await restart(again())).status).toBe(403);
  vi.stubEnv('UMBRA_RESTART_EMAIL', 'demo@example.com');
  expect((await restart(again('https://foreign.example'))).status).toBe(403);
  expect(state.writes).toEqual([]);
});
