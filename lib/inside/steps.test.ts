import { describe, expect, it } from 'vitest';
// The panel is served as plain files beside the app, so it has no types of its own.
// @ts-expect-error -- plain JavaScript
import { applySignal, initial, view } from '../../public/por-dentro/steps.js';

type Row = { q: string; title: string; detail: string; status: string; type?: string | null };
type View = {
  kind: string; title: string; status: string; closing?: string; time?: string;
  actors: Record<'code' | 'database' | 'claude' | 'model', string>;
  groups: { title: string; status: string; time: string; steps: Row[] }[]; rows: Row[]; outside: Row[];
};
type Mark = [what: string, at: number, data?: Record<string, unknown>];

/** Plays the signals of one request and returns what the panel shows at the end. */
function play(type: string, hints: Record<string, unknown>, ...marks: Mark[]): View {
  let state = applySignal(initial(), { kind: 'signal', load: 1, id: 1, type, what: 'begin', data: hints, t: 0 });
  for (const [what, t, data] of marks) state = applySignal(state, { kind: 'signal', load: 1, id: 1, type, what, data, t });
  return view(state, marks.at(-1)?.[1] ?? 0) as View;
}
const screen = (path: string, section: string | null = null, idea: string | null = null) =>
  view(applySignal(initial(), { kind: 'screen', load: 1, path, section, idea, t: 0 }), 0) as View;
const steps = (v: View) => v.groups.flatMap(group => group.steps);
const step = (v: View, title: string) => steps(v).find(row => row.title === title);

describe('who does each job in the chat', () => {
  it('without history, Claude gets only the message and there is no citation to check', () => {
    const v = play('chat', { usesHistory: false }, ['stream', 2000], ['end', 9000, { citations: [] }]);
    expect(v.title).toBe('Chat, sin su historia');
    expect(step(v, '¿Qué contesto?')).toMatchObject({ q: 'claude', status: 'done', detail: 'Recibió solo el mensaje' });
    expect(step(v, '¿Existe la cita?')).toMatchObject({ q: 'code', status: 'idle' });
    expect(v.actors).toEqual({ code: 'done', database: 'done', claude: 'done', model: 'no' });
  });

  it('with history, the three moments are timed and the cited answers are named', () => {
    const v = play('chat', { usesHistory: true }, ['stream', 2000], ['control', 11500], ['end', 12000, { citations: ['R3', 'R8'] }], ['names', 12200, { names: ['Identidad', 'Cambios'] }]);
    expect(v.groups.map(group => group.time)).toEqual(['2,0 s', '9,5 s', '0,5 s']);
    expect(step(v, '¿Existe la cita?')).toMatchObject({ q: 'code', detail: 'Sí. Identidad y Cambios' });
    expect(v.closing).toBe('Infirió Claude, dos veces: al revisar el riesgo y al redactar.');
  });

  it('tells when the first draft failed the check and Claude wrote it again', () => {
    const marks: Mark[] = [['stream', 2000], ['control', 11000], ['again', 11100]];
    const during = play('chat', { usesHistory: true }, ...marks);
    expect(step(during, '¿Qué contesto?')).toMatchObject({ status: 'active', detail: 'La primera no pasó el control. La escribe de nuevo' });
    expect(step(during, '¿Existe la cita?')?.status).toBe('waiting');
    const after = play('chat', { usesHistory: true }, ...marks, ['control', 21000], ['end', 21400, { citations: ['R3'] }]);
    expect(after.groups.map(group => group.time)).toEqual(['2,0 s', '19,0 s', '0,4 s']);
    expect(step(after, '¿Qué contesto?')).toMatchObject({ status: 'done', detail: 'La primera no pasó el control. Esta es la segunda' });
    expect(after.closing).toBe('Infirió Claude, tres veces: al revisar el riesgo y al redactar dos veces.');
    const stopped = play('chat', { usesHistory: true }, ...marks, ['control', 21000], ['stopped', 21100, { status: 200, reason: 'invalid_attribution' }]);
    expect(steps(stopped).filter(row => row.status === 'stopped').map(row => row.title)).toEqual(['¿Existe la cita?']);
  });

  it('says so when an answer cites nothing', () => {
    const v = play('chat', { usesHistory: true }, ['stream', 1], ['control', 2], ['end', 3, { citations: [] }]);
    expect(step(v, '¿Existe la cita?')?.detail).toBe('Esta vez no citó ninguna respuesta');
  });

  it.each([
    ['invalid_attribution', 200, '¿Existe la cita?', 'No pasó el control de fuentes. La respuesta no se muestra.'],
    ['consent_required', 403, '¿Aceptaste?', 'Falta la aceptación. Sin eso no sigue.'],
    ['session_expired', 401, '¿Quién sos?', 'La sesión venció. Hay que volver a ingresar.'],
  ])('marks where it stopped: %s', (reason, status, title, detail) => {
    const marks: Mark[] = reason === 'invalid_attribution' ? [['stream', 1], ['control', 2]] : [];
    const v = play('chat', { usesHistory: true }, ...marks, ['stopped', 3, { status, reason }]);
    expect(v.status).toBe('stopped');
    expect(steps(v).filter(row => row.status === 'stopped')).toEqual([expect.objectContaining({ title, detail })]);
  });

  it('never presents a failed safety check as a finding about the person', () => {
    const failed = play('chat', { usesHistory: true }, ['stopped', 1, { status: 451, reason: 'crisis', severity: 'classifier_error' }]);
    const found = play('chat', { usesHistory: true }, ['stopped', 1, { status: 451, reason: 'crisis', severity: 'med' }]);
    expect(step(failed, '¿Hay riesgo?')?.detail).toBe('No se pudo revisar. Si no puede revisar, no sigue.');
    expect(step(found, '¿Hay riesgo?')?.detail).toContain('Puede equivocarse');
  });
});

describe('who does each job in the interview', () => {
  it('only Claude and the experimental model infer, and the numbers stay hidden', () => {
    const v = play('analysis', {}, ['end', 13000, { answered: 8, written: 2, timings: { model: 412, claude: 11860 } }]);
    expect(steps(v).map(row => row.q)).toEqual(['database', 'code', 'model', 'code', 'claude', 'code', 'database']);
    expect(step(v, 'da cinco números')?.detail).toBe('Leyó solo lo escrito. Tardó 0,4 s');
    expect(step(v, '¿Se pueden mostrar?')?.detail).toBe('No. Quedan ocultos y Claude no los recibe');
    expect(v.closing).toBe('Infirieron dos: el modelo propio estimó y Claude interpretó.');
  });

  it('claims no working time the server did not report', () => {
    const v = play('analysis', {}, ['end', 13000, { answered: 8, written: 2, timings: {} }]);
    expect(steps(v).some(row => row.detail.includes('Tardó'))).toBe(false);
  });

  it('a chosen option is not sent to the risk check', () => {
    const v = play('interview', { wrote: false }, ['end', 300, { turn: 3, total: 8, finished: false }]);
    expect(step(v, '¿Hay riesgo?')).toMatchObject({ q: 'claude', status: 'idle' });
    expect(v.closing).toBe('Nadie infirió: el código y la base alcanzaron.');
  });
});

describe('what the panel says about a screen', () => {
  it('names the origin the app declares, and claims none when it declares none', () => {
    expect(screen('/dashboard/perfil', 'Tu entrevista', 'ai').rows.find(row => row.q === 'claude')?.title).toBe('propuso la idea');
    expect(screen('/dashboard/perfil', 'Tu entrevista', 'rule').rows.find(row => row.q === 'code')?.title).toBe('armó la idea');
    expect(screen('/dashboard/perfil', 'Tu entrevista').actors.claude).toBe('waiting');
  });

  it('gives each section of the profile a different kind of fact', () => {
    const kinds = ['Tu cuestionario', 'Tu lectura', 'Otras miradas'].map(section => screen('/dashboard/perfil', section).rows.map(row => row.type).filter(Boolean));
    expect(kinds).toEqual([['Contado', 'Calculado'], ['Interpretado'], ['Interpretado', 'Estimado']]);
  });

  it('stops saying «working» when the page that asked is gone', () => {
    let state = applySignal(initial(), { kind: 'signal', load: 1, id: 1, type: 'analysis', what: 'begin', data: {}, t: 0 });
    expect((view(state, 500) as View).status).toBe('active');
    state = applySignal(state, { kind: 'screen', load: 2, path: '/plan', section: null, idea: null, t: 5000 });
    expect(view(state, 5000) as View).toMatchObject({ kind: 'screen', title: 'Las actividades' });
  });
});
