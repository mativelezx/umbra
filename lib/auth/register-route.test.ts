// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  createUser: vi.fn(),
  signInWithPassword: vi.fn(),
  sendWelcome: vi.fn(),
  tasks: [] as Array<() => Promise<void>>,
}));

vi.mock('next/server', async (original) => ({
  ...(await original<typeof import('next/server')>()),
  after: (task: () => Promise<void>) => {
    mocks.tasks.push(task);
  },
}));
vi.mock('@/lib/supabase/server', () => ({
  createServiceClient: () => ({ auth: { admin: { createUser: mocks.createUser } } }),
  createClient: async () => ({ auth: { signInWithPassword: mocks.signInWithPassword } }),
}));
vi.mock('@/lib/email/welcome', () => ({
  sendWelcomeForNewAccount: mocks.sendWelcome,
}));

import { POST } from '@/app/api/auth/register/route';

const makeReq = (body: unknown, origin = 'https://umbra.example') =>
  new Request(`${origin}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', origin, 'x-forwarded-for': '198.51.100.77' },
    body: JSON.stringify(body),
  });

describe('POST /api/auth/register', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.tasks.length = 0;
    mocks.createUser.mockResolvedValue({
      data: { user: { id: 'u-new', email: 'sofia@example.com', created_at: new Date().toISOString() } },
      error: null,
    });
    mocks.signInWithPassword.mockResolvedValue({ error: null });
    mocks.sendWelcome.mockResolvedValue(true);
  });

  it('creates an active user, signs them in, and schedules welcome email via Resend', async () => {
    const res = await POST(makeReq({ name: 'Sofía', email: 'Sofia@Example.com', password: 'StrongPassword1!' }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, registered: true });
    expect(mocks.createUser).toHaveBeenCalledWith({
      email: 'sofia@example.com',
      password: 'StrongPassword1!',
      email_confirm: true,
      user_metadata: { full_name: 'Sofía' },
    });
    expect(mocks.signInWithPassword).toHaveBeenCalledWith({
      email: 'sofia@example.com',
      password: 'StrongPassword1!',
    });
    expect(mocks.tasks).toHaveLength(1);
    await mocks.tasks[0]();
    expect(mocks.sendWelcome).toHaveBeenCalled();
  });

  it('returns 409 user_already_exists when email is already registered', async () => {
    mocks.createUser.mockResolvedValue({
      data: { user: null },
      error: { code: 'email_exists', message: 'A user with this email address has already been registered' },
    });
    const res = await POST(makeReq({ email: 'dup@example.com', password: 'StrongPassword1!' }));
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({ ok: false, error: 'user_already_exists' });
  });

  it('rejects weak passwords and cross-origin requests', async () => {
    const weak = await POST(makeReq({ email: 'sofia@example.com', password: 'short' }));
    expect(weak.status).toBe(400);
    expect(await weak.json()).toEqual({ ok: false, error: 'weak_password' });

    const badOrigin = await POST(
      new Request('https://umbra.example/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', origin: 'https://evil.example' },
        body: JSON.stringify({ email: 'sofia@example.com', password: 'StrongPassword1!' }),
      }),
    );
    expect(badOrigin.status).toBe(403);
  });
});
