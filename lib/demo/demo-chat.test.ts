// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { splitReply } from '@/lib/chat/attribution';
import { sampleContext } from '@/lib/demo/interior';
import { buildAnaThesisConversations } from '@/lib/demo/ana-conversations';
import { threadRows } from '@/components/chat/ChatThread';
import { CrisisDetected } from '@/lib/errors';

const mocks = vi.hoisted(() => ({
  runSafetyPipeline: vi.fn(),
  claudeStream: vi.fn(),
}));

vi.mock('@/lib/chat/pipeline', () => ({ runSafetyPipeline: mocks.runSafetyPipeline }));
vi.mock('@/lib/claude/client', () => ({ claudeStream: mocks.claudeStream }));

import { POST } from '@/app/api/demo/chat/route';

async function* chunks(items: Array<{ type: 'text'; text: string } | { type: 'done' }>) {
  for (const item of items) yield item;
}

describe('Ana preloaded thesis conversations', () => {
  it('includes all 5 thesis conversations with valid verifiable citations and side-by-side comparison', () => {
    const context = sampleContext('unreviewed');
    const threads = buildAnaThesisConversations(context);
    expect(threads).toHaveLength(5);

    // Thread 1: central thesis comparison (Solo mi mensaje vs Con mi historia)
    const rows = threadRows(threads[0].messages);
    expect(rows).toHaveLength(1);
    expect(rows[0].kind).toBe('pair');
    const second = splitReply(threads[0].messages[3].content);
    expect(second.ids).toEqual(['R3', 'R8']);
    expect(second.version).toBe(Date.parse(context.updatedAt));

    // Thread 2: 3-message toggle demonstration
    expect(threads[1].messages).toHaveLength(6);
    expect(splitReply(threads[1].messages[1].content).ids).toEqual(['R8']);
    expect(splitReply(threads[1].messages[3].content).basis).toBe('isolated');
    expect(splitReply(threads[1].messages[5].content).ids).toEqual(['R8']);

    // Threads 3-5: Espejo, Guía, Reto
    expect(threads.slice(2).map(t => t.tag)).toEqual(['Modo Espejo', 'Modo Guía', 'Modo Reto']);
  });

  it('drops interview citations when Ana withdraws her interview', () => {
    const dismissed = sampleContext('dismissed');
    const threads = buildAnaThesisConversations(dismissed);
    const second = splitReply(threads[0].messages[3].content);
    expect(second.ids).toEqual([]);
    expect(second.basis).toBe('uncited');
  });
});

describe('POST /api/demo/chat', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('ANTHROPIC_API_KEY', 'sk-ant-synthetic');
    mocks.runSafetyPipeline.mockResolvedValue({ safe: true, regex: { severity: 'none', hits: [] }, classifier: null, sampled: true });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  const makeReq = (body: unknown) =>
    new Request('https://umbra.example/api/demo/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', origin: 'https://umbra.example', 'x-forwarded-for': '203.0.113.42' },
      body: JSON.stringify(body),
    });

  const compare = () => POST(makeReq({
    message: 'Me voy a Bariloche y quiero elevar mi creatividad haciendo cosas que me hagan bien.',
    useContext: true, fresh: true, mode: 'guide',
    history: [{ role: 'assistant', content: 'RESPUESTA ANTERIOR' }],
  }));
  const draft = (reply: string, sources: string[]) => mocks.claudeStream.mockImplementationOnce(() =>
    chunks([{ type: 'text', text: JSON.stringify({ basis: sources.length ? 'profile' : 'message', reply, sources }) },
      { type: 'done' }]));

  it('retries an uncited Bariloche comparison and only releases a concrete supported answer', async () => {
    draft('Llevá el cuaderno y dibujá un letrero en Bariloche.', []);
    draft('Contaste «Llevo un cuaderno en la mochila». En Bariloche, dibujá un cartel que te llame la atención.', ['R3']);
    const wire = await (await compare()).text();
    expect(wire).toContain('"step":"rewriting"');
    expect(wire).not.toContain('Llevá el cuaderno');
    expect(wire).toContain('Llevo un cuaderno en la mochila');
    expect(wire).toContain('R3 ·');
    expect(wire).not.toContain('sin citas');
    expect(mocks.claudeStream).toHaveBeenCalledTimes(2);
    for (const [input] of mocks.claudeStream.mock.calls) {
      expect(input.system).toContain('Llevo un cuaderno en la mochila');
      expect(input.system).toContain('comparar con su historia');
      expect(input.system).toContain('una cita breve entre «»');
      expect(input.prompt).not.toContain('RESPUESTA ANTERIOR');
    }
  });

  it.each(['«»', '“”', '""'])('restores the original first letter of a verbatim excerpt inside %s', async marks => {
    draft(`Escribiste ${marks[0]}llevo un cuaderno en la mochila${marks[1]}.`, ['R3']);
    const response = await POST(makeReq({
      message: '¿Qué conté que llevo en la mochila cuando viajo en colectivo por Córdoba?',
      useContext: true, fresh: true,
    }));
    const wire = await response.text();
    expect(wire).toContain('Llevo un cuaderno en la mochila');
    expect(wire).not.toContain('llevo un cuaderno en la mochila');
    expect(wire).toContain('R3 ·');
    expect(wire).not.toContain('rewriting');
    expect(mocks.claudeStream).toHaveBeenCalledOnce();
  });

  it.each([
    ['no sources', 'Probá algo distinto en tu viaje.', []],
    ['cosmetic tag', 'Hacé algo distinto en tu viaje.', ['R3']],
    ['one word', 'Sacá el «cuaderno» en el viaje.', ['R3']],
    ['unattributed paraphrase', 'En tu entrevista contaste que llevás un cuaderno en la mochila.', ['R3']],
    ['different word', 'Contaste «llevo un libro en la mochila».', ['R3']],
    ['other differences in case', 'Contaste «llevo un Cuaderno en la mochila».', ['R3']],
    ['wrong record with lowercased initial', 'Contaste «llevo un cuaderno en la mochila».', ['R8']],
    ['wrong source', 'Contaste «Llevo un cuaderno en la mochila».', ['R8']],
    ['made up quote', 'Contaste «Reservé un viaje a Bariloche».', ['R3']],
    ['made up source', 'Contaste «Llevo un cuaderno en la mochila».', ['R16']],
  ] as [string, string, string[]][])('replaces two drafts with %s with a neutral notice and no source', async (_, text, sources) => {
    draft(text, sources);
    draft(text, sources);
    const wire = await (await compare()).text();
    expect(mocks.claudeStream).toHaveBeenCalledTimes(2);
    expect(wire).not.toContain(text);
    expect(wire).toContain('No pude vincular esta respuesta con tu historia');
    expect(wire).not.toContain('R3 ·');
    expect(wire).toContain('"type":"done"');
  });

  it('cannot force a reference to the interview for an unrelated question', async () => {
    draft('Sin vínculo', []);
    draft('Sin vínculo', []);
    const response = await POST(makeReq({ message: '¿Cuánto es doce multiplicado por nueve?', useContext: true, fresh: true }));
    const wire = await response.text();
    expect(wire).toContain('No pude vincular esta respuesta');
    expect(wire).not.toContain('Sin vínculo');
    expect(wire).not.toContain('cuaderno');
    expect(mocks.claudeStream).toHaveBeenCalledTimes(2);
  });

  it('keeps an ordinary general turn possible and does not turn an option into an authored quote', async () => {
    draft('La capital es Lima.', []);
    const ordinary = await POST(makeReq({ message: '¿Cuál es la capital de Perú?', useContext: true }));
    expect(await ordinary.text()).toContain('La capital es Lima.');
    draft('Elegiste crear algo. ¿Qué podrías hacer hoy en papel?', ['R1']);
    const wire = await (await compare()).text();
    expect(wire).toContain('R1 ·');
    expect(wire).not.toContain('rewriting');
    expect(mocks.claudeStream).toHaveBeenCalledTimes(2);
  });

  it('does not restore a withdrawn interview to satisfy a comparison', async () => {
    draft('Contaste «Llevo un cuaderno en la mochila».', ['R3']);
    draft('Sin detalles.', []);
    const res = await POST(makeReq({ message: '¿Qué llevaba?', useContext: true, fresh: true, review: 'dismissed' }));
    expect(await res.text()).toContain('No pude vincular esta respuesta');
    for (const [input] of mocks.claudeStream.mock.calls) expect(input.system).not.toContain('cuaderno en la mochila');
  });

  it('streams a grounded AI response citing Ana interview sources', async () => {
    mocks.claudeStream.mockImplementationOnce(() =>
      chunks([
        {
          type: 'text',
          text: JSON.stringify({
            basis: 'profile',
            sources: ['R3', 'R8'],
            reply: 'Elegí una sola fachada antes del sábado para arrancar con tu amiga.',
          }),
        },
        { type: 'done' },
      ]),
    );

    const res = await POST(makeReq({ message: 'Quiero retomar el dibujo este sábado.', useContext: true, mode: 'guide' }));
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/event-stream');
    const raw = await res.text();
    expect(raw).toContain('"type":"start"');
    expect(raw).toContain('"type":"done"');
    expect(raw).toContain('R3, R8');
  });

  it('returns 451 with crisis resources when safety pipeline triggers', async () => {
    mocks.runSafetyPipeline.mockRejectedValueOnce(new CrisisDetected('high', ['autolesion']));
    const res = await POST(makeReq({ message: 'mensaje de crisis', useContext: true }));
    expect(res.status).toBe(451);
    const body = await res.json();
    expect(body.error).toBe('crisis');
    expect(Array.isArray(body.resources)).toBe(true);
  });

  it('returns 503 ai_unavailable when ANTHROPIC_API_KEY is not configured', async () => {
    vi.stubEnv('ANTHROPIC_API_KEY', '');
    const res = await POST(makeReq({ message: 'Hola Ana', useContext: true }));
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ ok: false, error: 'ai_unavailable' });
  });

  it('marks isolated responses cleanly when useContext is false', async () => {
    mocks.claudeStream.mockImplementationOnce(() =>
      chunks([{ type: 'text', text: 'Probá dibujar diez minutos en papel común.' }, { type: 'done' }]),
    );
    const res = await POST(makeReq({ message: 'Quiero retomar el dibujo.', useContext: false, fresh: true }));
    expect(res.status).toBe(200);
    const raw = await res.text();
    expect(raw).toContain('solo mensaje');
    expect(mocks.claudeStream).toHaveBeenCalledOnce();
    expect(mocks.claudeStream.mock.calls[0][0].system).not.toMatch(/cuaderno en la mochila|Comparación con la historia/);
  });
});
