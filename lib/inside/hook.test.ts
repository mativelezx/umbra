import { describe, expect, it, vi } from 'vitest';
// @ts-expect-error -- plain JavaScript served beside the app
import { citations, install, timings } from '../../public/por-dentro/hook.js';

type Signal = { id: number; type: string; what: string; data: Record<string, unknown> };
const SECRET = 'Algo muy personal que no tiene que salir de la app';

/** A stand-in for the window of the app, with a server that always answers the same. */
function appWindow(answer: () => Promise<Response>) {
  const signals: Signal[] = [], fetch = vi.fn(answer);
  const w = { fetch: fetch as unknown as typeof globalThis.fetch, location: new URL('https://umbra.test/chat') };
  install(w, (signal: Signal) => signals.push(signal));
  const last = () => vi.waitFor(() => { const signal = signals.at(-1); expect(['end', 'stopped']).toContain(signal?.what); return signal as Signal; });
  return { w, fetch, signals, last };
}
const stream = (...events: object[]) => async () => new Response(events.map(e => `data: ${JSON.stringify(e)}\n\n`).join(''), { headers: { 'content-type': 'text/event-stream' } });
const post = (body: object): RequestInit => ({ method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

describe('the panel only watches', () => {
  it('hands the app its own request and its own response, untouched', async () => {
    const answer = new Response(JSON.stringify({ ok: true, data: { planId: 'p1' } }), { headers: { 'content-type': 'application/json' } });
    const { w, fetch, last } = appWindow(async () => answer);
    const init = post({ regenerate: true });
    const got = await w.fetch('/api/plan', init);
    expect(got).toBe(answer);
    expect(fetch).toHaveBeenCalledWith('/api/plan', init);
    expect(await got.json()).toEqual({ ok: true, data: { planId: 'p1' } });
    expect((await last()).what).toBe('end');
  });

  it('never passes on what the person wrote nor what the AI answered', async () => {
    const { w, signals, last } = appWindow(stream({ type: 'start' }, { type: 'text', chunk: `${SECRET}\n\nBase de Umbra · R3 · 2026-12-12T15:00:00.000Z` }, { type: 'done' }));
    await w.fetch('/api/chat', post({ message: SECRET, useContext: true }));
    expect((await last()).data).toMatchObject({ citations: ['R3'] });
    expect(JSON.stringify(signals)).not.toContain('personal');
    expect(signals[0]).toMatchObject({ type: 'chat', what: 'begin', data: { usesHistory: true } });
  });

  it('reports each check and that the answer was written again', async () => {
    const { w, signals, last } = appWindow(stream({ type: 'start' }, { type: 'status', step: 'checking' }, { type: 'status', step: 'rewriting' },
      { type: 'status', step: 'checking' }, { type: 'text', chunk: 'Hola.' }, { type: 'done' }));
    await w.fetch('/api/chat', post({ message: SECRET, useContext: true }));
    await last();
    expect(signals.map(signal => signal.what)).toEqual(['begin', 'stream', 'control', 'again', 'control', 'text', 'end']);
  });

  it('ignores every request it does not explain', async () => {
    const { w, signals } = appWindow(async () => new Response('{}'));
    await w.fetch('/api/privacy/data', { method: 'DELETE' });
    await w.fetch('https://otra.test/api/chat', post({ message: SECRET }));
    expect(signals).toEqual([]);
  });

  it('closes its copy when the reply ends, so the app can close its own', async () => {
    // Safari behaves like this server: the connection stays open after the last event.
    const text = new TextEncoder(), events = [{ type: 'start' }, { type: 'text', chunk: 'Hola.' }, { type: 'done' }];
    const body = new ReadableStream<Uint8Array>({ start(c) { for (const e of events) c.enqueue(text.encode(`data: ${JSON.stringify(e)}\n\n`)); } });
    const { w, last } = appWindow(async () => new Response(body, { headers: { 'content-type': 'text/event-stream' } }));
    const reader = (await w.fetch('/api/chat', post({ message: 'x' }))).body!.getReader();
    for (let i = 0; i < events.length; i++) await reader.read();
    await last();
    expect(await Promise.race([reader.cancel().then(() => 'closed'), new Promise(done => setTimeout(done, 400, 'stuck'))])).toBe('closed');
  });

  it('lets a network failure reach the app as it is', async () => {
    const failure = new TypeError('Failed to fetch');
    const { w, last } = appWindow(async () => { throw failure; });
    await expect(w.fetch('/api/chat', post({ message: 'x' }))).rejects.toBe(failure);
    expect(await last()).toMatchObject({ what: 'stopped', data: { reason: 'offline' } });
  });
});

it('reads the label the server adds, never one written inside the answer', () => {
  expect(citations('Texto.\n\nBase de Umbra · R3, R8 · 2026-12-12T15:00:00.000Z')).toEqual(['R3', 'R8']);
  expect(citations('La respuesta R3 dice que te gusta dibujar.')).toEqual([]);
  expect(citations('Texto.\n\nBase de Umbra · otra cosa · 2026')).toEqual([]);
});

it('reads the times the server measured and drops anything else', () => {
  expect(timings('model;dur=412, claude;dur=11860.4')).toEqual({ model: 412, claude: 11860 });
  expect(timings('cdn-cache;desc=HIT, total;dur=abc')).toEqual({});
  expect(timings(null)).toEqual({});
});
