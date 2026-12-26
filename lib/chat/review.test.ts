import { expect, it, vi } from 'vitest';
import { reviewInput } from './review';
import { runSafetyPipeline } from './pipeline';
vi.mock('./pipeline', () => ({ runSafetyPipeline: vi.fn() }));
it('reviews even ordinary messages, reserving budget before the provider', async () => {
  const rpc = vi.fn().mockResolvedValueOnce({ data: [{ allowed: true }] }).mockResolvedValueOnce({ data: { allowed: false } });
  const client = { rpc } as unknown as Parameters<typeof reviewInput>[0];
  const input = { message: 'Salí a caminar.' };
  await reviewInput(client, 'fiction', input);
  expect(runSafetyPipeline).toHaveBeenCalledWith({ ...input, sampleRate: 1 });
  await expect(reviewInput(client, 'fiction', input)).rejects.toThrow('rate_limited');
  expect(runSafetyPipeline).toHaveBeenCalledTimes(1);
});
it('does not call a database failure «no allowance left», and still stops', async () => {
  vi.mocked(runSafetyPipeline).mockClear();
  const client = { rpc: vi.fn().mockResolvedValue({ data: null, error: { message: 'down' } }) } as unknown as Parameters<typeof reviewInput>[0];
  await expect(reviewInput(client, 'fiction', { message: 'Salí a caminar.' })).rejects.toThrow('storage_unavailable');
  expect(runSafetyPipeline).not.toHaveBeenCalled();
});
