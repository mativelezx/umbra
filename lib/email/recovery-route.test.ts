// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  generateLink: vi.fn(),
  resetPasswordForEmail: vi.fn(),
  sendPasswordRecoveryEmail: vi.fn(),
}));

vi.mock('@/lib/supabase/server', () => ({
  createServiceClient: () => ({ auth: { admin: { generateLink: mocks.generateLink } } }),
  createClient: async () => ({ auth: { resetPasswordForEmail: mocks.resetPasswordForEmail } }),
}));
vi.mock('@/lib/email/resend', async (original) => {
  const mod = await original<typeof import('@/lib/email/resend')>();
  return { ...mod, sendPasswordRecoveryEmail: mocks.sendPasswordRecoveryEmail };
});

import { POST } from '@/app/api/auth/recovery/route';
import { EmailConfigError, EmailSendError } from '@/lib/email/resend';

const makeReq = (body: unknown, origin = 'https://umbra.example') =>
  new Request(`${origin}/api/auth/recovery`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', origin },
    body: JSON.stringify(body),
  });

describe('POST /api/auth/recovery', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.generateLink.mockResolvedValue({
      data: { properties: { hashed_token: 'hash-123', action_link: 'https://supa/link' } },
      error: null,
    });
    mocks.sendPasswordRecoveryEmail.mockResolvedValue(undefined);
    mocks.resetPasswordForEmail.mockResolvedValue({ error: null });
  });

  it('sends branded recovery email through Resend with callback token_hash link', async () => {
    const res = await POST(makeReq({ email: 'Ana@Example.com' }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, sent: true, provider: 'resend' });
    expect(mocks.sendPasswordRecoveryEmail).toHaveBeenCalledWith(expect.objectContaining({
      to: 'ana@example.com',
      actionUrl: 'https://umbra.example/auth/callback?token_hash=hash-123&type=recovery&next=%2Freset-password',
    }));
  });

  it('hides unknown emails without leaking account existence', async () => {
    mocks.generateLink.mockResolvedValue({ data: null, error: { code: 'user_not_found', message: 'User not found' } });
    const res = await POST(makeReq({ email: 'nobody@example.com' }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, sent: true });
    expect(mocks.sendPasswordRecoveryEmail).not.toHaveBeenCalled();
  });

  it('falls back to Supabase Auth recovery when Resend is sandbox-restricted', async () => {
    mocks.sendPasswordRecoveryEmail.mockRejectedValue(new EmailConfigError('restricted'));
    const res = await POST(makeReq({ email: 'guest@example.com' }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, sent: true, provider: 'supabase' });
    expect(mocks.resetPasswordForEmail).toHaveBeenCalledWith('guest@example.com', {
      redirectTo: 'https://umbra.example/auth/callback?next=/reset-password',
    });
  });

  it('reports 503 when Resend fails with a transport error', async () => {
    mocks.sendPasswordRecoveryEmail.mockRejectedValue(new EmailSendError('timeout'));
    const res = await POST(makeReq({ email: 'ana@example.com' }));
    expect(res.status).toBe(503);
  });

  it('rejects cross-origin and invalid emails', async () => {
    const badOrigin = await POST(new Request('https://umbra.example/api/auth/recovery', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', origin: 'https://evil.example' },
      body: JSON.stringify({ email: 'ana@example.com' }),
    }));
    expect(badOrigin.status).toBe(403);
    const badEmail = await POST(makeReq({ email: 'not-an-email' }));
    expect(badEmail.status).toBe(400);
  });
});
