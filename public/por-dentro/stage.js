// Puts the app and the panel side by side. The app runs in its own frame, the same as always:
// this page only watches the requests it makes and which screen is open. It never writes to it.
// The observer is optional: if its file does not arrive, the panel stays still and the app opens the same.
let install = () => false;
const observer = import('./hook.js').then(m => { install = m.install; }, () => {});

const $ = id => document.getElementById(id);
const app = $('app'), panel = $('panel'), slot = $('slot'), opener = $('opener');
const queue = [], LIMIT = 80, MIN_WIDTH = 1104, MIN_HEIGHT = 600, narrow = matchMedia('(max-width: 899px)');
let listener = null, load = 0, last = '', chat = null, returned = 0, chosen = false;

function send(m) {
  queue.push(m); if (queue.length > LIMIT) queue.shift();
  if (listener) listener(m);
}

// Every page of the app reports here as soon as it opens, before any request (app/layout.tsx).
window.umbraInside = w => {
  const thisLoad = Date.now();
  const ready = install(w, signal => {
    if (signal.type === 'chat') chat = signal.what === 'end' && signal.data.citations?.length ? { ...signal, load: thisLoad, until: Date.now() + 4000 } : null;
    send({ kind: 'signal', ...signal, load: thisLoad });
  });
  if (ready) { load = thisLoad; last = ''; chat = null; }
};

// The card in the app says where the idea comes from. If it does not, neither does the panel.
function ideaAuthor(d, tab) {
  const t = d.getElementById(tab.getAttribute('aria-controls'))?.textContent || '';
  return t.includes('La IA propuso esta relación') ? 'ai' : /Una regla (?:toma|cruza)|No interviene la IA/.test(t) ? 'rule' : null;
}

function currentScreen() {
  const d = app.contentDocument, l = app.contentWindow.location;
  const path = l.pathname.replace(/\/+$/, '') || '/';
  const tab = path === '/dashboard/perfil' ? d.querySelector('[role="tab"][aria-selected="true"]') : null;
  const section = tab?.getAttribute('aria-label') || null;
  return { path, section, idea: section === 'Tu entrevista' ? ideaAuthor(d, tab) : null };
}

// The app names each answer by its topic («Identidad»). The panel reads that same name from the screen.
function readNames(d) {
  if (!chat || Date.now() < chat.t + 120) return;
  if (Date.now() > chat.until) { chat = null; return; }
  // The last reply on screen: it has no such button while it is still being written.
  const button = [...([...d.querySelectorAll('.message-reply')].pop()?.querySelectorAll('button[aria-expanded]') || [])].find(b => b.textContent.startsWith('De dónde salió:'));
  const names = [...(button?.querySelectorAll('span') || [])].map(s => s.textContent.trim()).filter(x => x && x !== 'De dónde salió:');
  if (names.length !== chat.data.citations.length) return;
  send({ kind: 'signal', id: chat.id, type: 'chat', what: 'names', data: { names }, load: chat.load, t: Date.now() }); chat = null;
}

// Another site refuses to open inside a frame and leaves it blank, and so does a page that
// did not arrive because the connection dropped. Both cases go back to the last screen.
function recover() {
  try { if (app.contentWindow.location.href) return false; } catch { /* not a page of this app */ }
  if (Date.now() - returned > 3000) { returned = Date.now(); app.src = last ? location.origin + last.split('|')[0] : destination(); }
  return true;
}

function watch() {
  if (recover()) return;
  try {
    const d = app.contentDocument, w = app.contentWindow;
    if (!d || d.readyState === 'loading' || w.location.href === 'about:blank') return;
    window.umbraInside(w); // in case the page did not report
    readNames(d);
    const v = currentScreen(), key = [v.path, v.section, v.idea].join('|');
    if (key === last) return;
    last = key;
    // Reloading brings back the same screen. From the sign-in page, the one the person was going to.
    if (v.path !== '/login') history.replaceState(null, '', '/por-dentro?ver=' + encodeURIComponent(v.path).replaceAll('%2F', '/'));
    send({ kind: 'screen', ...v, load, t: Date.now() });
  } catch { /* the page is changing right now: the next look will find it */ }
}

// The app needs about 1100 × 600 px to look the way it does on a computer, with the story beside the chat.
// If they do not fit, it is drawn a little smaller.
function fit() {
  const width = slot.clientWidth, height = slot.clientHeight, exact = Math.min(width / MIN_WIDTH, height / MIN_HEIGHT);
  const scale = window.innerWidth >= 900 && exact < 1 && exact >= .74 ? exact : 1;
  app.style.width = width / scale + 'px'; app.style.height = height / scale + 'px';
  app.style.transform = scale === 1 ? 'none' : `scale(${scale})`;
}

function place(visible) { document.body.dataset.panel = visible ? 'open' : 'closed'; opener.hidden = visible; fit(); }

function show(visible) {
  chosen = true; place(visible);
  (visible ? panel.contentDocument?.getElementById('hide') : opener)?.focus({ preventScroll: true });
}

window.umbraStage = {
  connect(f) { listener = f; let current = null; try { current = { ...currentScreen(), load, t: Date.now() }; } catch { /* not open yet */ } return { queue: [...queue], current }; },
  hide: () => show(false),
  enlarge: () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(),
};

// Only addresses of this same app are opened, and never this page inside itself.
// With the origin in front, «//other.site» left over from a crafted link is still a path of this app.
function destination() {
  const view = new URLSearchParams(location.search).get('ver') || '/chat';
  try {
    const u = new URL(view, location.origin);
    if (/^\/(?![/\\])/.test(view) && u.origin === location.origin && !u.pathname.startsWith('/por-dentro') && !u.pathname.startsWith('/api')) return u.origin + u.pathname;
  } catch { /* malformed address */ }
  return location.origin + '/chat';
}

if (window.self !== window.top) location.replace(destination());
else {
  opener.addEventListener('click', () => show(true));
  // In a narrow window the panel covers half of the app, the sign-in button included: it waits closed until someone opens it.
  narrow.addEventListener('change', () => { if (!chosen) place(!narrow.matches); });
  addEventListener('resize', fit); place(!narrow.matches);
  // It has to be in place before the app makes its first request, but the app does not wait for it more than this.
  Promise.race([observer, new Promise(done => setTimeout(done, 4000))]).then(() => { app.src = destination(); setInterval(watch, 200); });
}
