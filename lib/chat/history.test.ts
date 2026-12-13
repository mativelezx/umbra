// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET as list } from '@/app/api/chat/conversations/route';
import { GET as detail } from '@/app/api/chat/conversations/[id]/route';

const session = vi.hoisted(() => ({ user: vi.fn(), from: vi.fn() }));
// No elevated client in this fixture. Reads use the same session as getUser.
vi.mock('@/lib/supabase/edge', () => ({
  createEdgeClient: () => ({ auth: { getUser: session.user }, from: session.from }),
}));

const root = 'https://example.org/api/chat/conversations';
const id = '3a609f82-3493-4e89-955f-f76be7880c71';
const conversation = { id, user_id: 'owner', created_at: '2026-12-10T15:00:00Z' };
const message = { id: 'one', conversation_id: id, role: 'user', content: '¿Qué relacionaste?', created_at: '2026-12-10T15:05:00Z' };

function records(data: unknown, error: unknown = null) {
  const result = { data, error };
  return {
    select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(), in: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(), limit: vi.fn().mockResolvedValue(result),
    maybeSingle: vi.fn().mockResolvedValue(result), ...result,
  };
}

beforeEach(() => {
  session.from.mockReset();
  session.user.mockResolvedValue({ data: { user: { id: 'owner' } } });
});
afterEach(() => { vi.restoreAllMocks(); });

describe('Conversation history for the signed-in account', () => {
  it('rejects both reads before touching a table when the session has expired', async () => {
    session.user.mockResolvedValue({ data: { user: null } });
    expect((await list(new Request(root))).status).toBe(401);
    expect((await detail(new Request(root + '/' + id))).status).toBe(401);
    expect(session.from).not.toHaveBeenCalled();
  });

  it('collects summaries only for the IDs already read by this owner', async () => {
    const rows = records([conversation]);
    const messages = records([message]);
    session.from.mockReturnValueOnce(rows).mockReturnValueOnce(messages);
    const response = await list(new Request(root));
    expect(response.status).toBe(200);
    expect(rows.eq).toHaveBeenCalledWith('user_id', 'owner');
    expect(messages.in).toHaveBeenCalledWith('conversation_id', [id]);
    expect((await response.json()).data.conversations).toMatchObject([
      { id, title: message.content, messageCount: 1, lastMessageAt: message.created_at },
    ]);
  });

  it('does not query messages when an owned conversation cannot be found', async () => {
    const rows = records(null);
    session.from.mockReturnValueOnce(rows);
    expect((await detail(new Request(root + '/' + id))).status).toBe(404);
    expect(rows.eq).toHaveBeenCalledWith('id', id);
    expect(rows.eq).toHaveBeenCalledWith('user_id', 'owner');
    expect(session.from).toHaveBeenCalledTimes(1);
  });

  it('returns a saved thread through the same session without private column names', async () => {
    const messages = records([message]);
    session.from.mockReturnValueOnce(records(conversation)).mockReturnValueOnce(messages);
    const response = await detail(new Request(root + '/' + id));
    expect(messages.eq).toHaveBeenCalledWith('conversation_id', id);
    expect((await response.json()).data).toEqual({
      id, createdAt: conversation.created_at,
      messages: [{ id: message.id, role: message.role, content: message.content, createdAt: message.created_at }],
    });
  });

  it('distinguishes an empty history from unavailable data without returning internal details', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    session.from.mockReturnValueOnce(records([]));
    expect((await (await list(new Request(root))).json()).data.conversations).toEqual([]);
    for (const read of [list, detail]) {
      const failure = () => records(null, { message: 'internal database detail' });
      session.from.mockReturnValueOnce(failure());
      expect(await (await read(new Request(root + '/' + id))).json()).toEqual({ ok: false, error: 'internal' });
      session.from.mockReturnValueOnce(records(read === list ? [conversation] : conversation)).mockReturnValueOnce(failure());
      expect(await (await read(new Request(root + '/' + id))).json()).toEqual({ ok: false, error: 'internal' });
    }
  });
});
