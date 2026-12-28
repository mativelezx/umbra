// Watches the requests the app already makes and reports what happened.
// It changes no request and no response: the app always gets its own response, untouched.
// It neither keeps nor forwards texts: only minimal facts (with or without history, outcome, cited sources).
const ROUTES = {
  'POST /api/chat': 'chat',
  'POST /api/demo/chat': 'chat',
  'POST /api/onboarding/next': 'interview',
  'POST /api/onboarding/undo': 'undo',
  'POST /api/onboarding/seed': 'importText',
  'POST /api/analyze': 'analysis',
  'POST /api/self-report': 'questionnaire',
  'POST /api/narrative': 'reading',
  'POST /api/plan': 'plan',
  'POST /api/reflection': 'decision',
  'POST /api/carta': 'letter',
  'POST /api/consent': 'consent',
};
const LABEL = '\n\nBase de Umbra · ';

// «Base de Umbra · R3, R8 · 2026-…» is the label the server adds once the citation passed the check.
export function citations(text) {
  const i = text.lastIndexOf(LABEL);
  const m = i < 0 ? null : /^((?:R\d{1,2}|BFI)(?:, (?:R\d{1,2}|BFI)){0,3}) · /.exec(text.slice(i + LABEL.length));
  return m ? m[1].split(', ') : [];
}
// When comparing two experiences, Claude picks from a list and the server builds the sentence: the label ends in numbers.
const fromList = text => /Base de Umbra · .+Z · [\d,-]+$/.test(text);

// «model;dur=412, claude;dur=9120»: the server measures how long each one worked.
export function timings(header) {
  const t = {};
  for (const part of String(header || '').split(',')) {
    const m = /^\s*([a-z]{3,12})\s*;\s*dur=(\d{1,6})(?:\.\d+)?\s*$/.exec(part);
    if (m) t[m[1]] = Number(m[2]);
  }
  return t;
}

/** w: the window of the app. notify: gets every signal. */
export function install(w, notify) {
  const original = w.fetch;
  if (typeof original !== 'function' || w.__umbraInside) return false;
  try { Object.defineProperty(w, '__umbraInside', { value: true }); } catch { return false; }
  let number = 0;
  const report = (id, type, what, data) => {
    try { notify({ id, type, what, data: data || {}, t: Date.now() }); } catch { /* the panel can never disturb the app */ }
  };

  function recognize(request, options) {
    const address = typeof request === 'string' ? request : typeof request.href === 'string' ? request.href : request.url;
    const url = new URL(address, w.location.href);
    const method = String((options && options.method) || (request && typeof request === 'object' && request.method) || 'GET').toUpperCase();
    if (url.origin === w.location.origin) return ROUTES[method + ' ' + url.pathname] || null;
    if (method === 'PATCH' && url.hostname.endsWith('.supabase.co') && url.pathname === '/rest/v1/development_plans') return 'mark';
    return null;
  }

  // Only hints are read from the request, never the text.
  function hints(type, options) {
    const raw = options && options.body;
    if (typeof raw !== 'string') return {};
    const c = JSON.parse(raw);
    if (type === 'chat') return { usesHistory: typeof c.useContext === 'boolean' ? c.useContext : null, continues: typeof c.conversationId === 'string', again: c.fresh === true };
    if (type === 'interview') {
      const r = c.previousAnswer;
      return { starting: !r, resumes: !r && typeof c.sessionId === 'string', wrote: !!r && (r.type === 'open_text' || (typeof r.context === 'string' && r.context.trim().length > 0)) };
    }
    if (type === 'reading' || type === 'plan') return { redo: c.regenerate === true };
    if (type === 'decision') return { decision: typeof c.review === 'string' ? c.review : null };
    return {};
  }

  async function followStream(id, type, copy) {
    const reader = copy.body.getReader(), decoder = new TextDecoder();
    let rest = '', text = '', started = false;
    // Safari keeps the app's own copy open until this one is closed too, whatever the outcome.
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        rest += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');
        const parts = rest.split('\n\n');
        rest = parts.pop() || '';
        for (const part of parts) {
          if (!part.startsWith('data: ')) continue;
          let e; try { e = JSON.parse(part.slice(6)); } catch { continue; }
          if (e.type === 'start') report(id, type, 'stream');
          else if (e.type === 'status' && e.step === 'checking') report(id, type, 'control');
          else if (e.type === 'status' && e.step === 'rewriting') report(id, type, 'again');
          else if (e.type === 'text' && typeof e.chunk === 'string') {
            text += e.chunk;
            if (!started && e.chunk.trim()) { started = true; report(id, type, 'text', { citations: citations(text) }); }
          } else if (e.type === 'done') { report(id, type, 'end', { citations: citations(text), fromList: fromList(text) }); return; }
          else if (e.type === 'error') { report(id, type, 'stopped', { status: 200, reason: String(e.message || 'stream_error').slice(0, 40) }); return; }
        }
      }
      report(id, type, 'stopped', { status: 200, reason: 'cut' });
    } finally { reader.cancel().catch(() => {}); }
  }

  async function follow(id, type, response) {
    const status = response.status, mime = response.headers.get('content-type') || '';
    if (response.ok && mime.includes('text/event-stream') && response.body) return followStream(id, type, response.clone());
    if (type === 'mark') return report(id, type, status === 200 ? 'end' : 'stopped', { status });
    let c = null;
    if (mime.includes('application/json')) c = await response.clone().json();
    if (!response.ok || !c || c.ok === false) {
      return report(id, type, 'stopped', { status, reason: String((c && c.error) || 'no_response').slice(0, 40), severity: c && typeof c.severity === 'string' ? c.severity : null });
    }
    const d = c.data || {}, r = { status, timings: timings(response.headers.get('server-timing')) };
    if (type === 'interview' || type === 'undo') Object.assign(r, { turn: Number(d.turnNumber) || null, total: Number(d.maxTurns) || null, finished: d.done === true });
    if (type === 'analysis' && d.counts) Object.assign(r, { answered: Number(d.counts.answered) || 0, written: Number(d.counts.written) || 0, imported: d.counts.imported === true });
    report(id, type, 'end', r);
  }

  const aborted = e => e && e.name === 'AbortError';
  w.fetch = function fetch(request, options) {
    let type = null, id = 0;
    try {
      type = recognize(request, options);
      if (type) {
        id = ++number;
        let data = {}; try { data = hints(type, options); } catch { /* no hints */ }
        report(id, type, 'begin', data);
      }
    } catch { type = null; }
    const promise = Reflect.apply(original, w, arguments);
    if (type) {
      promise.then(
        r => { follow(id, type, r).catch(e => report(id, type, 'stopped', { status: 0, reason: aborted(e) ? 'aborted' : 'cut' })); },
        e => { report(id, type, 'stopped', { status: 0, reason: aborted(e) ? 'aborted' : 'offline' }); },
      );
    }
    return promise;
  };
  return true;
}
