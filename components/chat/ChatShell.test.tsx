import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { ChatShell } from './ChatShell';
import { WorkspaceViews } from '@/components/layout/WorkspaceViews';
import { sampleContext } from '@/lib/demo/interior';
import { DEMO_BIG_FIVE, DEMO_JUNG_FUNCTIONS } from '@/lib/demo/seed';

vi.mock('next/navigation', () => ({ useRouter: () => ({refresh:vi.fn()}), usePathname: () => '/chat' }));

vi.mock('@/components/layout/LayoutShell', () => ({
  LayoutShell: ({ children }: { children: ReactNode }) => <main>{children}</main>,
}));

beforeEach(() => {
  vi.stubGlobal('innerWidth', 390);
  Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', { configurable: true, value: vi.fn() });
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
});

afterEach(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView');
  Reflect.deleteProperty(HTMLElement.prototype, 'scrollTo');
});

it('lets a narrow-screen user open history, load a conversation, and start again', async () => {
  const scrollIntoView = vi.fn();
  const scrollTo = vi.fn();
  Object.defineProperty(HTMLElement.prototype, 'scrollTo', { configurable: true, value: scrollTo });
  Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', { configurable: true, value: scrollIntoView });
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  const fetchMock = vi.fn(async (url: string) => new Response(JSON.stringify({
    data: url.endsWith('/conversations')
      ? { conversations: [{ id: 'synthetic-chat', title: 'Conversación de prueba', preview: '', createdAt: '2026-09-07', lastMessageAt: '2026-09-07', messageCount: 1 }] }
      : { id: 'synthetic-chat', messages: [{ id: 'synthetic-message', role: 'user', content: 'Un mensaje sintético para esta prueba.' }] },
  }), { status: 200 }));
  vi.stubGlobal('fetch', fetchMock);

  render(<ChatShell profile={null} />);
  expect(scrollIntoView).not.toHaveBeenCalled();
  const toggle = screen.getByRole('button', { name: 'Tus conversaciones' });
  expect(toggle).toHaveAttribute('aria-expanded', 'false');
  fireEvent.click(toggle);
  expect(toggle).toHaveAttribute('aria-expanded', 'true');
  fireEvent.click(await screen.findByRole('button', { name: /Conversación de prueba/ }));
  expect(await screen.findByText('Un mensaje sintético para esta prueba.')).toBeInTheDocument();
  expect(scrollIntoView).not.toHaveBeenCalled();
  expect(scrollTo).toHaveBeenCalledWith({ behavior: 'instant', top: expect.any(Number) });
  expect(scrollTo.mock.instances.at(-1)).toBe(screen.getByRole('region', { name: 'Mensajes de la conversación' }));
  expect(toggle).toHaveAttribute('aria-expanded', 'false');
  expect(fetchMock).toHaveBeenCalledWith('/api/chat/conversations/synthetic-chat', { signal: expect.any(AbortSignal) });

  fireEvent.click(toggle);
  fireEvent.click(screen.getByRole('button', { name: 'Empezar una conversación nueva' }));
  await waitFor(() => expect(screen.queryByText('Un mensaje sintético para esta prueba.')).not.toBeInTheDocument());
  expect(toggle).toHaveAttribute('aria-expanded', 'false');
});

const sse = (body: string) => new Response(body, { headers: { 'Content-Type': 'text/event-stream' } });
const event = (body: Record<string, unknown>) => `data: ${JSON.stringify(body)}\n\n`;
function setupChat(response: () => Promise<Response> | Response) {
  const fetchMock = vi.fn((url: string) => url === '/api/chat'
    ? Promise.resolve(response())
    : Promise.resolve(Response.json({ data: { conversations: [] } })));
  vi.stubGlobal('fetch', fetchMock);
  render(<ChatShell profile={null} />);
  fireEvent.change(screen.getByRole('textbox', { name: 'Tu mensaje' }), { target: { value: 'Texto ficticio para probar una conversación.' } });
  fireEvent.click(screen.getByRole('button', { name: 'Enviar mensaje' }));
  return fetchMock;
}

it.each([
  ['error event', event({ type: 'text', chunk: 'Respuesta parcial' }) + event({ type: 'error', message: 'provider_failed' })],
  ['EOF without completion', event({ type: 'text', chunk: 'Respuesta parcial' })],
  ['malformed frame', 'data: {invalid}\n\n'],
  ['empty completion', event({ type: 'done' })],
])('shows a recoverable failure for %s instead of an apparently completed answer', async (_name, body) => {
  setupChat(() => sse(body));
  expect(await screen.findByRole('alert')).toHaveTextContent('No llegó la respuesta. Tu pregunta sigue acá.');
  expect(screen.getByRole('button', { name: 'Intentar de nuevo' })).toBeEnabled();
  expect(screen.queryByText('Respuesta parcial')).not.toBeInTheDocument();
  expect(screen.getByText('Texto ficticio para probar una conversación.')).toBeInTheDocument();
  expect(screen.getByRole('textbox', { name: 'Tu mensaje' })).toBeEnabled();
});

it('says when an answer is being written again and shows only the one that passed the check', async () => {
  const encoder = new TextEncoder();
  let send: (body: Record<string, unknown>) => void = () => undefined, close = () => {};
  const body = new ReadableStream<Uint8Array>({ start(controller) {
    send = data => controller.enqueue(encoder.encode(event(data)));
    close = () => controller.close();
  } });
  setupChat(() => new Response(body, { headers: { 'Content-Type': 'text/event-stream' } }));
  await act(async () => { send({ type: 'start', conversationId: 'qa-conversation' }); send({ type: 'status', step: 'checking' }); });
  expect(await screen.findByText('Comprobando las citas…')).toBeInTheDocument();
  await act(async () => send({ type: 'status', step: 'rewriting' }));
  expect(await screen.findByText('Escribiendo de nuevo…')).toBeInTheDocument();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  await act(async () => { send({ type: 'status', step: 'checking' }); send({ type: 'text', chunk: 'La segunda respuesta.' }); send({ type: 'done' }); close(); });
  expect(await screen.findByText('La segunda respuesta.')).toBeInTheDocument();
  await waitFor(() => expect(screen.getByRole('textbox', { name: 'Tu mensaje' })).toBeEnabled());
});

it('accepts completed text and sends its conversation id with the following message', async () => {
  const fetchMock = setupChat(() => sse(event({ type: 'start', conversationId: 'qa-conversation' }) + event({ type: 'text', chunk: 'Respuesta completa.' }) + event({ type: 'done' })));
  expect(await screen.findByText('Respuesta completa.')).toBeInTheDocument();
  await waitFor(() => expect(screen.getByRole('textbox', { name: 'Tu mensaje' })).toBeEnabled());
  fireEvent.change(screen.getByRole('textbox', { name: 'Tu mensaje' }), { target: { value: 'Segunda pregunta ficticia.' } });
  fireEvent.click(screen.getByRole('button', { name: 'Enviar mensaje' }));
  const requests = fetchMock.mock.calls.filter(([url]) => url === '/api/chat');
  expect(requests).toHaveLength(2);
  const options = (fetchMock.mock.calls as unknown as Array<[string, RequestInit]>).filter(([url]) => url === '/api/chat')[1][1];
  expect(JSON.parse(String(options.body)).conversationId).toBe('qa-conversation');
  await waitFor(() => expect(screen.getByRole('textbox', { name: 'Tu mensaje' })).toBeEnabled());
});

it.each([
  ['rate_limited', 429, 'Llegaste al límite de uso de hoy. Se renueva'],
  ['session_expired', 401, 'Tu sesión se cerró. Volvé a entrar'],
])('explains %s without leaving a streaming placeholder', async (error, status, message) => {
  setupChat(() => Response.json({ error }, { status }));
  expect(await screen.findByRole('alert')).toHaveTextContent(message);
  // The question goes back to the composer, so nothing has to be typed twice.
  expect(screen.getByRole('textbox', { name: 'Tu mensaje' })).toHaveValue('Texto ficticio para probar una conversación.');
  expect(screen.getByRole('textbox', { name: 'Tu mensaje' })).toBeEnabled();
});

it('ignores a late response after the user starts a new conversation', async () => {
  let resolveResponse!: (response: Response) => void;
  const response = new Promise<Response>(resolve => { resolveResponse = resolve; });
  setupChat(() => response);
  fireEvent.click(screen.getByRole('button', { name: 'Tus conversaciones' }));
  fireEvent.click(screen.getByRole('button', { name: 'Empezar una conversación nueva' }));
  await act(async () => resolveResponse(sse(event({ type: 'start', conversationId: 'stale' }) + event({ type: 'text', chunk: 'Texto tardío que no pertenece a esta conversación.' }) + event({ type: 'done' }))));
  expect(screen.queryByText('Texto tardío que no pertenece a esta conversación.')).not.toBeInTheDocument();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expect(screen.getByRole('textbox', { name: 'Tu mensaje' })).toBeEnabled();
});

it('keeps what is written when the history is turned off or on', () => {
  const fetchMock = vi.fn(async () => Response.json({ data:{conversations:[]} }));
  vi.stubGlobal('fetch',fetchMock);
  render(<WorkspaceViews><ChatShell profile={{ firstName:'Ana', archetype:'sage', context:sampleContext('unreviewed') }} /></WorkspaceViews>);
  const input = screen.getByRole('textbox',{name:'Tu mensaje'});
  fireEvent.change(input,{target:{value:'Una pregunta a medio escribir'}});
  for (const name of ['Solo mi mensaje','Con mi historia']) {
    fireEvent.click(screen.getByRole('radio',{name}));
    expect(screen.getByRole('radio',{name})).toBeChecked();
    expect(input).toHaveValue('Una pregunta a medio escribir');
  }
  fireEvent.click(screen.getByRole('button',{name:'Qué pasa con esto'}));
  expect(screen.getByText('Preguntás y elegís si se usa tu historia.')).toBeInTheDocument();
  expect(input).toHaveValue('Una pregunta a medio escribir');
  expect(fetchMock).not.toHaveBeenCalled();
});

it('carries one unsent draft between Hoy and Chat only for the same profile version', async () => {
  const fetchMock = vi.fn(async () => Response.json({ data:{conversations:[]} }));
  vi.stubGlobal('fetch',fetchMock);
  const context = sampleContext('unreviewed');
  const show = (daily: boolean, updatedAt: string) => <WorkspaceViews>
    <ChatShell key={String(daily)} daily={daily} profile={{ firstName:'Ana', archetype:'sage', context:{...context, updatedAt} }} />
  </WorkspaceViews>;
  const shell = render(show(true,context.updatedAt));
  const input = () => screen.getByRole('textbox',{name:'Tu mensaje'});
  fireEvent.change(input(),{target:{value:'Una pregunta privada sin enviar'}});
  shell.rerender(show(false,context.updatedAt));
  expect(input()).toHaveValue('Una pregunta privada sin enviar');
  shell.rerender(show(true,'2026-12-14T00:00:00.000Z'));
  expect(input()).toHaveValue('');
  expect(fetchMock).not.toHaveBeenCalled();
});

it('rechecks ownership when returning to a chat and forgets a rejected conversation', async () => {
  const requests: string[] = [];
  let allowed = true;
  vi.stubGlobal('fetch', vi.fn(async (url:string) => {
    requests.push(url);
    if (url === '/api/chat') return sse(event({type:'start',conversationId:'owned'})+event({type:'text',chunk:'Respuesta nueva.'})+event({type:'done'}));
    return allowed ? Response.json({data:{id:'owned',messages:[{id:'a1',role:'assistant',content:'Conversación recuperada.'}]}})
      : Response.json({error:'not_found'},{status:404});
  }));
  const show = (daily:boolean) => <WorkspaceViews><ChatShell key={String(daily)} daily={daily} profile={null} /></WorkspaceViews>;
  const shell = render(show(true));
  const input = () => screen.getByRole('textbox',{name:'Tu mensaje'});
  fireEvent.change(input(),{target:{value:'Pregunta de prueba'}});
  fireEvent.click(screen.getByRole('button',{name:'Enviar mensaje'}));
  await screen.findByText('Respuesta nueva.');
  await waitFor(() => expect(input()).toBeEnabled());
  fireEvent.change(input(),{target:{value:'Segunda pregunta'}});
  shell.rerender(show(false));
  await screen.findByText('Conversación recuperada.');
  expect(input()).toHaveValue('Segunda pregunta');
  allowed = false;
  shell.rerender(show(true));
  await screen.findByText(/No pudimos abrir esta conversación\./);
  expect(input()).toHaveValue('');
  expect(screen.queryByText('Conversación recuperada.')).not.toBeInTheDocument();
  shell.rerender(show(false));
  expect(requests).toEqual(['/api/chat','/api/chat/conversations/owned','/api/chat/conversations/owned']);
});

it('retries an unanswered question once, without repeating it in the thread', async () => {
  let attempt = 0;
  const fetchMock = setupChat(() => attempt++
    ? sse(event({ type: 'start', conversationId: 'qa' }) + event({ type: 'text', chunk: 'Ahora sí.' }) + event({ type: 'done' }))
    : sse(event({ type: 'error', message: 'provider_failed' })));
  fireEvent.click(await screen.findByRole('button', { name: 'Intentar de nuevo' }));
  expect(await screen.findByText('Ahora sí.')).toBeInTheDocument();
  expect(screen.getAllByText('Texto ficticio para probar una conversación.')).toHaveLength(1);
  expect(fetchMock.mock.calls.filter(([url]) => url === '/api/chat')).toHaveLength(2);
});

it('treats a manual toggle and a repeated question as a fresh comparison', async () => {
  const context = sampleContext('unreviewed');
  const bodies: Array<{ fresh?: boolean; useContext?: boolean }> = [];
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
    if (url !== '/api/chat') return Response.json({ data: { conversations: [] } });
    bodies.push(JSON.parse(String(init?.body)));
    const chunk = bodies.length === 1 ? 'Idea general.\n\nBase de Umbra · solo mensaje' : 'Con lo que contaste.';
    return sse(event({ type: 'start', conversationId: 'qa' }) + event({ type: 'text', chunk }) + event({ type: 'done' }));
  }));
  render(<ChatShell profile={{ firstName: 'Ana', archetype: 'creator', bigFive: DEMO_BIG_FIVE, jungFunctions: DEMO_JUNG_FUNCTIONS, context }} />);
  for (const name of ['Solo mi mensaje', 'Con mi historia']) {
    fireEvent.click(screen.getByRole('radio', { name }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Tu mensaje' }), { target: { value: '¿Qué llevo a Bariloche?' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar mensaje' }));
    await screen.findByText(name === 'Solo mi mensaje' ? 'Idea general.' : 'Con lo que contaste.');
  }
  expect(bodies).toHaveLength(2);
  expect(bodies[1]).toMatchObject({ fresh: true, useContext: true });
});

it('keeps the earlier answer out when a failed comparison is tried again', async () => {
  const context = sampleContext('unreviewed');
  const reply = (chunk: string) => sse(event({ type: 'start', conversationId: 'qa' }) + event({ type: 'text', chunk }) + event({ type: 'done' }));
  const replies = [() => reply('Una respuesta general.\n\nBase de Umbra · solo mensaje'), () => sse(event({ type: 'error', message: 'stream_error' })), () => reply('Con lo que contaste.')];
  const bodies: Array<{ fresh?: boolean; useContext?: boolean }> = [];
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
    if (url !== '/api/chat') return Response.json({ data: { conversations: [] } });
    bodies.push(JSON.parse(String(init?.body)));
    return replies[bodies.length - 1]();
  }));
  render(<ChatShell profile={{ firstName: 'Ana', archetype: 'creator', bigFive: DEMO_BIG_FIVE, jungFunctions: DEMO_JUNG_FUNCTIONS, context }} />);
  fireEvent.click(screen.getByRole('radio', { name: /solo mi mensaje/i }));
  fireEvent.change(screen.getByRole('textbox', { name: 'Tu mensaje' }), { target: { value: 'Una pregunta ficticia.' } });
  fireEvent.click(screen.getByRole('button', { name: 'Enviar mensaje' }));
  fireEvent.click(await screen.findByRole('button', { name: /probar con mi historia/i }));
  fireEvent.click(await screen.findByRole('button', { name: 'Intentar de nuevo' }));
  expect(await screen.findByText('Con lo que contaste.')).toBeInTheDocument();
  expect(bodies.map(({ fresh, useContext }) => ({ fresh, useContext }))).toEqual([
    { fresh: undefined, useContext: false }, { fresh: true, useContext: true }, { fresh: true, useContext: true },
  ]);
});

it('offers a new chat when the previous one closed after 45 minutes', async () => {
  let attempt = 0;
  const fetchMock = setupChat(() => attempt++
    ? sse(event({ type: 'start', conversationId: 'nuevo' }) + event({ type: 'text', chunk: 'Seguimos acá.' }) + event({ type: 'done' }))
    : Response.json({ error: 'conversation_closed' }, { status: 409 }));
  expect(await screen.findByRole('alert')).toHaveTextContent('se cerró después de 45 minutos sin mensajes');
  fireEvent.click(screen.getByRole('button', { name: 'Seguir en un chat nuevo' }));
  expect(await screen.findByText('Seguimos acá.')).toBeInTheDocument();
  const last = (fetchMock.mock.calls as unknown as Array<[string, RequestInit]>).filter(([url]) => url === '/api/chat').at(-1)!;
  expect(JSON.parse(String(last[1].body)).conversationId).toBeUndefined();
});

it('warns about a low allowance only when the server reports it', async () => {
  setupChat(() => sse(event({ type: 'start', conversationId: 'qa', quota: .12 }) + event({ type: 'text', chunk: 'Respuesta.' }) + event({ type: 'done' })));
  expect(await screen.findByText(/Te queda poco uso por hoy/)).toHaveTextContent('Se renueva');
});
