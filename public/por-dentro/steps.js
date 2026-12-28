// What each part does on each request. It comes from reading the code of this same app (app/api).
// Pure logic: it takes signals and returns what to show. It never touches the page.

export const ACTORS = {
  code: { name: 'Código', role: 'sigue reglas', icon: 'GearSix' },
  database: { name: 'Base', role: 'guarda', icon: 'Database' },
  claude: { name: 'Claude', role: 'interpreta', icon: 'ChatCircleDots' },
  model: { name: 'Modelo propio', role: 'estima', icon: 'Waveform' },
};
const person = { name: 'La persona', icon: 'User' };
export const who = q => ACTORS[q] || person;

// q: who · title · before: while working · after: how it went · key: to mark where it stopped · helper: who else works on that step
const step = (q, title, before, after = before, key = null, helper = null) => ({ q, title, before, after, key, helper, infers: q === 'claude' || q === 'model' });
const idle = (q, title, because) => ({ q, title, before: because, after: because, key: null, infers: false, idle: true });

const citeName = id => id === 'BFI' ? 'su cuestionario' : 'Resp. ' + id.slice(1);
// The app names each answer by its topic. Until that name is read, the number is used.
const citedNames = d => d.names?.length && d.names.length === (d.citations || []).length ? d.names : (d.citations || []).map(citeName);
const list = xs => xs.length < 2 ? xs.join('') : xs.slice(0, -1).join(', ') + ' y ' + xs[xs.length - 1];
const RISK = 'Un pedido aparte revisa lo escrito', READS = 'Al final lee las respuestas escritas';
const NUMBERS = ['ninguna', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez'];
const inWords = n => NUMBERS[n] || String(n), capital = x => x[0].toUpperCase() + x.slice(1);
const seconds = ms => (Math.max(0, ms) / 1000).toFixed(1).replace('.', ',') + ' s';
// The server measures how long each one worked. If it does not report it, nothing is said.
const took = (d, q) => Number.isFinite(d.timings?.[q]) ? ` Tardó ${seconds(d.timings[q])}` : '';

const BUILD = {
  chat(d) {
    // usesHistory: true, on · false, off · null, the app does not offer it because there is no profile yet
    const noProfile = d.usesHistory === null, withHistory = !noProfile && d.usesHistory !== false, citations = d.citations || [];
    // again: the same question, repeated to compare. It does not carry the earlier conversation.
    const carriesTalk = d.continues && !d.again, heading = d.again ? 'La misma pregunta' : 'Chat';
    const receives = withHistory ? (carriesTalk ? 'el mensaje, su historia y la charla' : 'el mensaje y su historia') : noProfile && carriesTalk ? 'el mensaje y la charla' : 'solo el mensaje';
    // again: the same question, asked by the person. redone: the first draft failed the check and the server asked for another one.
    const answer = d.redone ? step('claude', '¿Qué contesto?', 'La primera no pasó el control. La escribe de nuevo', 'La primera no pasó el control. Esta es la segunda', 'writes')
      : step('claude', '¿Qué contesto?', 'Recibe ' + receives, d.fromList ? 'Eligió de una lista y propuso una prueba' : 'Recibió ' + receives, 'writes');
    const saves = step('database', 'guarda la respuesta', 'En la conversación de esta cuenta', 'Quedó en la conversación de esta cuenta', 'save');
    return {
      title: withHistory ? `${heading}, con su historia` : noProfile ? 'Chat, todavía sin perfil' : `${heading}, sin su historia`,
      groups: [
        { title: 'Antes de contestar, en este orden', until: 'stream', steps: [
          step('code', '¿Quién sos?', 'Verifica la sesión', 'La sesión es válida', 'session'),
          step('code', '¿Aceptaste?', 'Busca la aceptación en la base', 'Sí. Está guardada en la base', 'consent', 'database'),
          withHistory ? step('code', '¿Uso tu historia?', 'Prendido: la pide a la base', 'Prendido: la base trajo su perfil', 'history', 'database')
            : noProfile ? step('code', '¿Uso tu historia?', 'Busca su perfil en la base', 'Todavía no hay: falta la entrevista', 'history', 'database')
              : step('code', '¿Uso tu historia?', 'Apagado: perfil e historial quedan afuera', undefined, 'history'),
          step('claude', '¿Hay riesgo?', RISK, 'No encontró señales', 'risk'),
        ] },
        // With history, the server reports when Claude finished and the check begins: two measured times.
        ...withHistory ? [
          { title: 'La respuesta', until: 'control', steps: [answer] },
          { title: 'El control, antes de mostrarla', until: 'end', steps: [
            step('code', '¿Existe la cita?', 'La busca entre las respuestas guardadas', citations.length ? 'Sí. ' + capital(list(citedNames(d))) : 'Esta vez no citó ninguna respuesta', 'citations'),
            saves,
          ] },
        ] : [
          { title: 'La respuesta, en este orden', until: 'end', steps: [
            answer, idle('code', '¿Existe la cita?', noProfile ? 'Sin perfil no hay citas que comprobar' : 'Sin historia no hay citas que comprobar'), saves,
          ] },
        ],
      ],
      outside: [idle('model', 'no participa en el chat', 'Sus números tampoco le llegan a Claude')],
      closing: d.redone ? 'Infirió Claude, tres veces: al revisar el riesgo y al redactar dos veces.' : 'Infirió Claude, dos veces: al revisar el riesgo y al redactar.',
    };
  },

  interview(d) {
    if (d.starting) {
      const continues = d.turn > 1;
      return {
        title: continues || (d.resumes && !d.turn) ? 'Retoma la entrevista' : 'Empieza la entrevista',
        groups: [{ title: 'En el servidor', until: 'end', steps: [
          step('code', '¿Quién sos? ¿Aceptaste?', 'Verifica la sesión y la aceptación', 'Sesión y aceptación en orden', 'session'),
          step('database', d.resumes || continues ? 'busca lo que ya respondió' : 'abre una entrevista nueva', 'Un registro de esta cuenta', continues ? `${d.turn === 2 ? 'Había una respuesta guardada' : `Había ${inWords(d.turn - 1)} respuestas guardadas`}` : 'Todavía sin respuestas', 'save'),
          step('code', continues ? `muestra la pregunta ${d.turn}` : 'muestra la primera pregunta', 'Ya está escrita: no la inventa la IA', undefined, 'next'),
        ] }],
        outside: [idle('claude', 'todavía no participa', 'Entra cuando hay algo escrito'), idle('model', 'todavía no participa', READS)],
        closing: 'Nadie infirió: el código buscó y mostró.',
      };
    }
    const n = d.number, total = d.total || 8, last = n && n >= total, closes = n && n === total - 1;
    return {
      title: n ? `Entrevista, respuesta ${n} de ${total}` : 'Entrevista, una respuesta',
      groups: [{ title: 'En el servidor, en este orden', until: 'end', steps: [
        step('code', '¿Es de esta pregunta?', 'La compara con la pregunta pendiente', 'Sí, corresponde', 'matches'),
        d.wrote ? step('claude', '¿Hay riesgo en lo escrito?', RISK, 'No encontró señales', 'risk')
          : idle('claude', '¿Hay riesgo?', 'Eligió opciones: no hay texto que revisar'),
        step('database', n ? `guarda la respuesta ${n}` : 'guarda la respuesta', 'Queda en esta cuenta', 'Si se corta, sigue desde acá', 'save'),
        last ? step('code', '¿Falta algo?', 'Revisa si están todas', 'No. Empieza el análisis', 'next')
          : closes ? step('claude', '¿Con qué pregunta cierro?', 'Elige una entre ocho ya escritas', 'Ya estaba escrita. Si Claude falla, la pone el código', 'next')
            : step('code', '¿Qué pregunta sigue?', 'Van en un orden fijo', n ? `La ${n + 1}, en un orden fijo` : 'La que toca, en un orden fijo', 'next'),
      ] }],
      outside: [idle('model', 'todavía no participa', READS)],
      closing: d.wrote && closes ? 'Le tocó a Claude, dos veces: revisar el riesgo y elegir el cierre.' : d.wrote ? 'Infirió Claude, una vez: al revisar el riesgo.' : closes ? 'Le tocó a Claude, una vez: elegir el cierre.' : 'Nadie infirió: el código y la base alcanzaron.',
    };
  },

  analysis(d) {
    const n = d.answered, e = d.written;
    return {
      title: 'Análisis de la entrevista',
      groups: [{ title: 'En el servidor, en este orden', until: 'end', steps: [
        step('database', 'trae las respuestas', 'Las que se guardaron una por una', n ? `Trajo las ${inWords(n)}` : undefined, 'load'),
        step('code', 'separa lo escrito de lo elegido', 'Siguen caminos distintos', n && n === e ? 'Todas escritas' : n && e ? `${capital(inWords(e))} ${e === 1 ? 'escrita' : 'escritas'}, ${inWords(n - e)} ${n - e === 1 ? 'elegida' : 'elegidas'}` : undefined, 'split'),
        step('model', 'da cinco números', 'Los estima leyendo solo lo escrito', 'Leyó solo lo escrito.' + took(d, 'model'), 'model'),
        step('code', '¿Se pueden mostrar?', 'Regla fija: sin respaldo, sin cifra', 'No. Quedan ocultos y Claude no los recibe', 'threshold'),
        step('claude', 'interpreta las respuestas', 'Propone una figura y busca una idea', 'Propuso una figura y buscó una idea.' + took(d, 'claude'), 'propose'),
        step('code', '¿La propuesta es válida?', 'Controla forma y límites', 'Sí. Si la idea no pasa, prueba con una regla', 'validate'),
        step('database', 'guarda el perfil', 'En esta cuenta', 'Quedó en esta cuenta', 'save'),
      ] }],
      outside: [], closing: 'Infirieron dos: el modelo propio estimó y Claude interpretó.',
    };
  },

  questionnaire: () => ({
    title: 'El cuestionario',
    groups: [{ title: 'En el servidor, en este orden', until: 'end', steps: [
      step('code', '¿Quién sos? ¿Aceptaste?', 'Verifica la sesión y la aceptación', 'Sesión y aceptación en orden', 'session'),
      step('code', 'calcula cinco promedios', 'Da vuelta las frases al revés, suma y divide', 'Dio vuelta las frases al revés, sumó y dividió', 'compute'),
      step('database', 'guarda el cuestionario', 'Las treinta respuestas y los promedios', 'Quedó en esta cuenta', 'save'),
    ] }],
    outside: [idle('claude', 'no participa', 'No hace la cuenta'), idle('model', 'no participa', 'Va por otro camino: lee textos')],
    closing: 'Nadie infirió: es un cálculo que se puede rehacer a mano.',
  }),

  reading: () => ({
    title: 'La lectura',
    groups: [{ title: 'En el servidor, en este orden', until: 'end', steps: [
      step('code', '¿Quién sos? ¿Aceptaste?', 'Verifica la sesión y la aceptación', 'Sesión y aceptación en orden', 'session'),
      step('database', 'trae el perfil', 'Entrevista y cuestionario', undefined, 'load'),
      step('claude', 'redacta la lectura', 'Propone una interpretación', 'Propuso una interpretación', 'writes'),
      step('code', '¿Llegó completa?', 'Si se corta, no la guarda', 'Sí', 'validate'),
      step('database', 'guarda la lectura', 'En esta cuenta', 'Al volver, es la misma', 'save'),
    ] }],
    outside: [idle('model', 'no participa', 'Claude no recibe sus números')],
    closing: 'Infirió Claude: es una interpretación y puede equivocarse.',
  }),

  plan: () => ({
    title: 'Las actividades',
    groups: [{ title: 'En el servidor, en este orden', until: 'end', steps: [
      step('code', '¿Quién sos? ¿Aceptaste?', 'Verifica la sesión y la aceptación', 'Sesión y aceptación en orden', 'session'),
      step('database', 'trae el perfil', 'Entrevista y cuestionario', undefined, 'load'),
      step('claude', 'propone las actividades', 'A partir de lo que contó la persona', undefined, 'writes'),
      step('code', '¿El plan está completo?', 'Tres temas, con sus pasos', 'Sí. Tres temas, con sus pasos', 'validate'),
      step('code', '¿Existe lo que cita?', 'Lo busca entre las respuestas', 'Si una cita no existe, la saca', 'sources'),
      step('database', 'guarda el plan', 'En esta cuenta', 'Quedó en esta cuenta', 'save'),
    ] }],
    outside: [idle('model', 'no participa', 'Claude no recibe sus números')],
    closing: 'Infirió Claude: propuso. La persona decide.',
  }),

  mark: () => ({
    title: 'Un paso marcado',
    groups: [{ title: 'Directo a la base, en este orden', until: 'end', steps: [
      step('code', 'manda la marca', 'Con la sesión de la persona', undefined, 'send'),
      step('database', '¿Es de esta cuenta?', 'La base revisa quién pide el cambio', 'Sí. Cada cuenta toca solo lo suyo', 'permission'),
      step('database', 'guarda la marca', 'En el plan de esta cuenta', 'Si recarga la página, sigue ahí', 'save'),
    ] }],
    outside: [idle('claude', 'no participa', 'Las actividades ya estaban propuestas'), idle('model', 'no participa', 'No hay texto nuevo que leer')],
    closing: 'Nadie infirió: solo se guardó.',
  }),

  decision: () => ({
    title: 'La persona decide',
    groups: [{ title: 'En el servidor', until: 'end', steps: [
      step('code', '¿Es la versión actual?', 'Compara la fecha del perfil', 'Sí', 'session'),
      step('database', 'guarda la decisión', 'En esta cuenta', 'Quedó en esta cuenta', 'save'),
    ] }],
    outside: [idle('claude', 'no participa', 'La decisión es de la persona'), idle('model', 'no participa', 'La decisión es de la persona')],
    closing: 'Nadie infirió: decidió la persona.',
  }),

  importText: () => ({
    title: 'Un texto de otra IA',
    groups: [{ title: 'En el servidor, en este orden', until: 'end', steps: [
      step('code', '¿Quién sos? ¿Aceptaste?', 'Verifica la sesión y la aceptación', 'Sesión y aceptación en orden', 'session'),
      step('claude', '¿Hay riesgo en el texto?', RISK, 'No encontró señales', 'risk'),
      step('database', 'guarda el texto', 'Con la marca de que no lo escribió la persona', undefined, 'save'),
    ] }],
    outside: [idle('model', 'no participa', 'Ese texto nunca le llega')],
    closing: 'Infirió Claude, una vez: al revisar el riesgo.',
  }),
};
const simple = (title, does, after, closing = 'Nadie infirió: solo se guardó.') => () => ({
  title, groups: [{ title: 'En el servidor', until: 'end', steps: [step('code', '¿Quién sos?', 'Verifica la sesión', 'La sesión es válida', 'session'), step('database', does, 'En esta cuenta', after, 'save')] }],
  outside: [idle('claude', 'no participa', 'No hay nada que interpretar'), idle('model', 'no participa', 'No hay nada que estimar')], closing,
});
BUILD.letter = simple('La carta al futuro', 'guarda la carta', 'Quedó en esta cuenta');
BUILD.consent = simple('La aceptación', 'guarda la aceptación', 'Quedó con su fecha');
BUILD.undo = simple('Vuelve a la pregunta anterior', 'recupera la respuesta anterior', 'Lista para corregir', 'Nadie infirió: se reabrió la pregunta anterior.');

// Where and why it stopped, in everyday words. Returns [step, reason]; without a step, it is explained below.
function whyStopped(type, f, d) {
  const m = f.reason, chat = type === 'chat';
  if (m === 'aborted') return [null, 'Se canceló desde la pantalla.'];
  if (m === 'offline' || m === 'cut') return [null, 'Se cortó la conexión. Hay que probar otra vez.'];
  if (type === 'mark') return [[401, 403, 406].includes(f.status) ? 'permission' : 'save', 'No se guardó. La app vuelve a la marca anterior.'];
  if (m === 'conversation_closed') return [null, 'Esta charla estuvo quieta más de 45 minutos. Hay que abrir otra.'];
  if (m === 'session_expired' || m === 'unauthenticated') return ['session', 'La sesión venció. Hay que volver a ingresar.'];
  if (m === 'consent_required') return [chat ? 'consent' : 'session', 'Falta la aceptación. Sin eso no sigue.'];
  if (m === 'consent_unavailable') return [chat ? 'consent' : 'session', 'La base no respondió. Hay que probar otra vez.'];
  if (m === 'crisis') return f.severity === 'classifier_error'
    ? ['risk', 'No se pudo revisar. Si no puede revisar, no sigue.']
    : ['risk', 'Vio una posible señal, frenó y mostró ayuda. Puede equivocarse.'];
  // The chat reserves quota twice (risk check and writing) and reports both the same way: if it is unclear which one failed, no step is marked.
  if (m === 'rate_limited' || m === 'budget_exceeded') return [chat || (d.wrote && d.number === (d.total || 8) - 1) ? null : { analysis: 'propose', reading: 'writes', plan: 'writes', interview: d.wrote ? 'risk' : 'next' }[type] || 'risk', 'Se terminó el cupo diario de esta cuenta. Es el freno de gasto.'];
  if (m === 'invalid_attribution') return ['citations', 'No pasó el control de fuentes. La respuesta no se muestra.'];
  if (m === 'profile_changed') return [chat ? (f.status === 200 ? 'citations' : 'history') : type === 'questionnaire' ? 'save' : 'session', 'El perfil cambió mientras tanto. Hay que recargar la página.'];
  if (m === 'question_changed' || m === 'session_closed') return ['matches', 'Esa pregunta ya no está abierta.'];
  if (m === 'session_incomplete') return ['load', 'Faltan respuestas. Sin la entrevista completa no analiza.'];
  if (m === 'ml_unavailable') return ['model', 'El modelo propio no respondió. Se avisa y no se inventa un número.'];
  if (type === 'plan' && m === 'ai_unavailable') return ['save', 'La base no pudo guardar el plan. Hay que pedirlo otra vez.'];
  if (type === 'plan' && m === 'internal') return ['writes', 'No llegó la propuesta de Claude. No se guardó nada.'];
  if (m === 'ai_unavailable') return [type === 'analysis' ? 'propose' : 'writes', 'Claude no pudo completar su parte. Lo anterior sigue guardado.'];
  if (m === 'invalid_plan') return ['validate', 'El plan llegó incompleto. No se guarda.'];
  if (m === 'stream_error') return ['writes', type === 'reading' ? 'La lectura no se completó. No se guarda a medias.' : 'La respuesta quedó incompleta. La app la descarta.'];
  if (m === 'storage_unavailable') return [chat ? 'history' : null, 'La base no respondió. Hay que probar otra vez.'];
  return [null, 'Algo falló y la app avisó. No completa con un dato inventado.'];
}

export const initial = () => ({ current: null, processes: [], focus: 'screen', pending: null, total: 8 });

export function applySignal(e, m) {
  if (!m || typeof m !== 'object') return e;
  if (m.kind === 'screen') {
    // On a new page, whatever was left halfway on the previous one can no longer report how it ended.
    const processes = e.processes.map(p => p.closed || !m.load || p.key.startsWith(m.load + ':') ? p : { ...p, closed: m.t, stop: { status: 0, reason: 'aborted' } });
    const latest = processes[processes.length - 1];
    return { ...e, processes, current: { path: m.path, section: m.section || null, idea: m.idea || null }, focus: latest && !latest.closed && m.t - latest.startedAt < 600 ? 'process' : 'screen' };
  }
  if (m.kind !== 'signal' || !BUILD[m.type]) return e;
  const key = (m.load || 0) + ':' + m.id;
  if (m.what === 'begin') {
    if (e.processes.some(p => p.key === key)) return e;
    const data = { ...m.data };
    if (m.type === 'interview' && !data.starting) { data.number = e.pending; data.total = e.total; }
    const p = { key, type: m.type, data, startedAt: m.t, marks: {}, closed: null, stop: null };
    return { ...e, processes: [...e.processes, p].sort((x, y) => x.startedAt - y.startedAt).slice(-12), focus: 'process' };
  }
  let pending = e.pending, total = e.total;
  const processes = e.processes.map(p => {
    if (p.key === key && m.what === 'names') return { ...p, data: { ...p.data, ...m.data } };
    if (p.key !== key || p.closed) return p;
    // The draft was rejected and Claude is writing again: the answer is in progress once more, and its time keeps counting.
    if (m.what === 'again') return { ...p, data: { ...p.data, redone: true }, marks: { ...p.marks, control: undefined } };
    const data = { ...p.data, ...m.data }, marks = { ...p.marks, [m.what]: m.t };
    if (m.what === 'stopped') return { ...p, data, marks, closed: m.t, stop: { ...m.data } };
    if (m.what === 'end') {
      if (p.type === 'interview' || p.type === 'undo') {
        if (data.total) total = data.total;
        if (p.type === 'interview' && !data.starting) data.number = data.finished ? total : data.turn ? data.turn - 1 : data.number;
        pending = data.finished ? null : data.turn || null; data.total = total;
      }
      return { ...p, data, marks: { ...marks, stream: marks.stream || m.t, text: marks.text || m.t, control: marks.control || m.t }, closed: m.t };
    }
    return { ...p, data, marks };
  });
  return { ...e, processes, pending, total };
}

// Without a row of its own nothing is claimed: it stays grey, with its role.
const absent = s => !s ? 'waiting' : s.title.startsWith('todavía') ? 'notYet' : 'no';

export function viewProcess(p, t) {
  const a = BUILD[p.type](p.data), [wanted, text] = p.stop ? whyStopped(p.type, p.stop, p.data) : [null, null];
  const key = a.groups.some(g => !p.marks[g.until] && g.steps.some(s => s.key === wanted)) ? wanted : null, stopAt = key ? a.groups.findIndex(g => g.steps.some(s => s.key === key)) : -1;
  let since = p.startedAt, isOpen = true, stopShown = false;
  const groups = a.groups.map((g, i) => {
    const closing = p.stop ? null : p.marks[g.until];
    const ready = !!closing, current = !ready && isOpen && !p.closed;
    const hasStop = p.stop && !stopShown && key && g.steps.some(s => s.key === key);
    // After a stop, the groups the app confirmed and those before the stopped one count as done.
    const confirmed = !!p.stop && (!!p.marks[g.until] || i < stopAt);
    let step = false;
    const steps = g.steps.map(s => {
      let status = s.idle ? 'idle' : ready || confirmed ? 'done' : current ? 'active' : 'waiting';
      if (p.stop && !confirmed) {
        if (hasStop && s.key === key && !step) { step = true; stopShown = true; status = 'stopped'; }
        else if (!s.idle) status = hasStop && !step ? 'done' : 'skipped';
      }
      return { ...s, status, detail: status === 'done' ? s.after : status === 'stopped' ? text : s.before };
    });
    const time = ready || confirmed ? (p.marks[g.until] ? seconds(p.marks[g.until] - since) : '') : current ? seconds(t - since) : '';
    if (ready || confirmed) since = p.marks[g.until] || since; else isOpen = false;
    return { title: g.title, status: ready || confirmed ? 'done' : current ? 'active' : 'waiting', time, steps };
  });
  const all = groups.flatMap(g => g.steps), actors = {};
  for (const q of Object.keys(ACTORS)) {
    const theirs = all.filter(s => (s.q === q || s.helper === q) && s.status !== 'idle'), own = [...all, ...a.outside].find(s => s.q === q);
    actors[q] = !theirs.length ? absent(own) : theirs.some(s => s.status === 'stopped') ? 'stopped' : theirs.some(s => s.status === 'active') ? 'active' : theirs.some(s => s.status === 'done') ? 'done' : 'waiting';
  }
  return {
    kind: 'process', title: a.title, groups, outside: a.outside.map(s => ({ ...s, status: 'idle', detail: s.before })), actors,
    status: p.stop ? 'stopped' : p.closed ? 'done' : 'active', time: seconds((p.closed || t) - p.startedAt),
    closing: p.stop ? (!key ? text : p.stop.reason === 'invalid_attribution' ? 'La app frenó. No muestra una respuesta sin controlar.' : p.stop.reason === 'crisis' ? 'La app frenó antes de seguir.' : 'La app frenó y avisó.') : p.closed ? a.closing : '',
  };
}

// What is already on screen: who made it and what kind of fact it is. type null = takes no part.
const fact = (q, type, title, detail) => ({ q, type, title, detail, status: type === null ? 'idle' : 'done' });
const SOURCE = 'De dónde sale lo que se ve';
const INTRO = { title: '¿Quién hace cada trabajo?', sub: 'Inferir: sacar una conclusión que puede fallar', rows: [
  fact('code', '', 'sigue reglas', 'Con el mismo dato da siempre lo mismo'),
  fact('database', '', 'guarda y devuelve', 'No interpreta nada'),
  fact('claude', 'infiere', 'lee y redacta', 'Puede variar y equivocarse'),
  fact('model', 'infiere', 'estima números', 'Lee lo escrito. Sus números no se muestran'),
] };
const INTERVIEW = (...idea) => ({ title: 'Tu entrevista', sub: SOURCE, rows: [
  fact('person', 'Contado', 'dio las respuestas', 'Eligió opciones y escribió'),
  fact('database', '', 'las guardó tal cual', 'Por eso se puede volver al original'),
  ...idea, fact('model', null, 'no participa acá', 'Sus números no aparecen en esta pantalla'),
] });
const SCREENS = {
  '/dashboard/perfil|Tu entrevista': INTERVIEW(fact('code', '', 'elige qué idea mostrar', 'Sale de una regla o de la IA')),
  '/dashboard/perfil|Tu entrevista|rule': INTERVIEW(fact('code', '', 'armó la idea', 'Una regla cruzó dos elecciones'), fact('claude', null, 'no participa acá', 'Esta idea no la escribió la IA')),
  '/dashboard/perfil|Tu entrevista|ai': INTERVIEW(fact('claude', 'Interpretado', 'propuso la idea', 'Es una hipótesis. Puede equivocarse'), fact('code', '', 'controló la idea', 'Lo que cita está en las respuestas')),
  '/dashboard/perfil|Tu cuestionario': { title: 'Tu cuestionario', sub: SOURCE, rows: [
    fact('person', 'Contado', 'marca 30 respuestas', 'De 1 a 5 en cada frase'),
    fact('code', 'Calculado', 'saca cinco promedios', 'Suma y divide. Se puede rehacer a mano'),
    fact('database', '', 'guarda las respuestas', 'Y los cinco promedios'),
    fact('claude', null, 'no participa', 'No hace la cuenta'),
    fact('model', null, 'no participa', 'Va por otro camino: lee textos'),
  ] },
  '/dashboard/perfil|Tu lectura': { title: 'Tu lectura', sub: SOURCE, rows: [
    fact('claude', 'Interpretado', 'redacta el texto', 'Es una propuesta. Puede equivocarse'),
    fact('code', '', 'controla que llegue entero', 'Si se corta, no se guarda'),
    fact('database', '', 'lo guarda', 'Al volver a entrar es el mismo'),
    fact('model', null, 'no participa', 'Claude no recibe sus números'),
  ] },
  '/dashboard/perfil|Otras miradas': { title: 'Otras miradas', sub: SOURCE, rows: [
    fact('claude', 'Interpretado', 'propone la figura', 'Una metáfora para pensar, no un resultado'),
    fact('model', 'Estimado', 'estima cinco números', 'Lee solo lo que escribió la persona'),
    fact('code', '', 'no los muestra', 'Regla fija: sin respaldo, sin cifra'),
    fact('database', '', 'guarda la figura', 'Al volver a entrar es la misma'),
  ] },
  '/plan': { title: 'Las actividades', sub: SOURCE, rows: [
    fact('claude', 'Interpretado', 'propone las actividades', 'A partir de lo que contó la persona'),
    fact('person', 'Contado', 'marca los pasos', 'La IA no los marca'),
    fact('database', '', 'guarda cada marca', 'Al recargar la página, vuelven de acá'),
    fact('code', '', 'cuenta los pasos hechos', 'Y controla que el plan llegue completo'),
    fact('model', null, 'no participa', 'Claude no recibe sus números'),
  ] },
  '/export': { title: 'El informe', sub: SOURCE, rows: [
    fact('database', '', 'trae lo que ya estaba', 'Perfil, lectura y actividades'),
    fact('code', '', 'arma el PDF', 'En este navegador, sin pedir nada nuevo'),
    fact('claude', null, 'no participa ahora', 'Lo que redactó ya estaba guardado'),
    fact('model', null, 'no suma números', 'El informe explica por qué no están'),
  ] },
  '/dashboard': { title: 'Hoy', sub: SOURCE, rows: [
    fact('database', '', 'trae las actividades', 'Las que ya estaban guardadas'),
    fact('code', '', 'elige cuál mostrar', 'Una empezada o la primera sin hacer'),
    fact('claude', 'Interpretado', 'las había propuesto', 'A partir de lo que contó la persona'),
    fact('model', null, 'no participa', 'Claude no recibe sus números'),
  ] },
  '/settings': { title: 'Mi cuenta', sub: 'Qué pasa con sus datos', rows: [
    fact('person', '', 'decide', 'Corregir, descargar o borrar'),
    fact('database', '', 'entrega o borra', 'Solo lo de esta cuenta'),
    fact('code', '', 'pide confirmar', 'Antes de borrar'),
    fact('claude', null, 'no participa', 'No hay nada que interpretar'),
    fact('model', null, 'no participa', 'No hay nada que estimar'),
  ] },
  '/interior': { title: 'El ejemplo sin cuenta', sub: 'El caso de Ana, con IA en vivo y charlas precargadas', rows: [
    fact('code', '', 'comprueba las fuentes', 'Sobre las respuestas de Ana'),
    fact('database', null, 'no participa', 'No se guarda nada'),
    fact('claude', 'Interpretado', 'responde en vivo', 'Con control de riesgo y citas'),
    fact('model', null, 'no participa', 'No le llega ningún texto'),
  ] },
  '/onboarding': { title: 'La entrevista', sub: 'Ocho preguntas, todas ya escritas', rows: [
    fact('code', '', 'muestra siete preguntas', 'Ya están escritas, en un orden fijo'),
    fact('claude', 'infiere', 'elige la octava', 'Entre ocho cierres ya escritos'),
    fact('database', '', 'guarda cada respuesta', 'Si se corta, sigue donde quedó'),
    fact('model', null, 'todavía no participa', READS),
  ] },
  '/recorrido': { title: 'El recorrido sin cuenta', sub: 'Ocho preguntas, sin enviar nada', rows: [
    fact('person', 'Contado', 'elige y escribe', 'Queda solo en esta página'),
    fact('code', '', 'muestra las preguntas', 'Y arma la devolución con tres reglas'),
    fact('database', null, 'no participa', 'Sin cuenta no se guarda nada'),
    fact('claude', null, 'no participa', 'Ninguna IA lee lo que se escribe'),
    fact('model', null, 'no participa', 'Tampoco le llega el texto'),
  ] },
  '/cuestionario': { title: 'El cuestionario sin cuenta', sub: 'Treinta frases, sin enviar nada', rows: [
    fact('person', 'Contado', 'marca de 1 a 5', 'Queda solo en esta página'),
    fact('code', 'Calculado', 'saca cinco promedios', 'Suma y divide'),
    fact('database', null, 'no participa', 'Sin cuenta no se guarda nada'),
    fact('claude', null, 'no participa', 'No hace la cuenta'),
    fact('model', null, 'no participa', 'Va por otro camino: lee textos'),
  ] },
  '/assessment': { title: 'El cuestionario', sub: 'Treinta frases, siempre las mismas', rows: [
    fact('person', 'Contado', 'marca de 1 a 5', 'Cuánto se reconoce en cada frase'),
    fact('code', 'Calculado', 'saca cinco promedios', 'Suma y divide'),
    fact('database', '', 'guarda al terminar', 'Las treinta respuestas, juntas'),
    fact('claude', null, 'no participa', 'No hace la cuenta'),
    fact('model', null, 'no participa', 'Va por otro camino: lee textos'),
  ] },
};

export function viewScreen(current) {
  const key = (current?.path || '') + (current?.section ? '|' + current.section : ''), v = SCREENS[key + '|' + current?.idea] || SCREENS[key] || (/^\/settings\//.test(key) && SCREENS['/settings']) || INTRO, actors = {};
  for (const q of Object.keys(ACTORS)) { const f = v.rows.find(x => x.q === q); actors[q] = f && f.status !== 'idle' ? 'done' : absent(f); }
  return { kind: 'screen', title: v.title, sub: v.sub, rows: v.rows, actors, status: 'idle' };
}

export function view(e, t) {
  // First whatever is still running. If nothing is, the last thing that ended, unless the screen changed.
  const p = e.processes.filter(x => !x.closed).pop() || (e.focus === 'process' && [...e.processes].sort((x, y) => x.closed - y.closed).pop());
  return p ? viewProcess(p, t) : viewScreen(e.current);
}
