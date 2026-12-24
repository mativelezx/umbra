// Draws the panel with what the stage reports (stage.js).
import { ICONS } from './icons.js';
import { ACTORS, who, initial, applySignal, view } from './steps.js';

const $ = id => document.getElementById(id);
const NOTE = {
  screen: 'Una ayuda para ver cómo trabaja Umbra. No cambia lo que hace la app.',
  process: 'El panel ve cuándo empieza y termina cada pedido. El orden sale del código de la app.',
};
const ABSENT = { no: 'no participa', notYet: 'todavía no' };
let state = initial(), painted = '';

function element(tag, attributes = {}, ...children) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attributes)) if (v != null) n.setAttribute(k, v);
  n.append(...children.filter(h => h != null)); return n;
}
function icon(name, size) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 256 256'); s.setAttribute('width', size); s.setAttribute('height', size); s.setAttribute('fill', 'currentColor'); s.setAttribute('aria-hidden', 'true');
  s.innerHTML = ICONS[name] || ''; return s;
}
const rem = n => (n * parseFloat(getComputedStyle(document.documentElement).fontSize)).toFixed(1);

function row(s, tag) {
  const q = who(s.q);
  return element('li', { class: 'step', 'data-e': s.status },
    element('i', {}, icon(s.status === 'stopped' ? 'WarningCircle' : q.icon, rem(1.08))),
    element('div', {}, element('strong', {}, element('b', {}, q.name), ' ', s.title), s.detail ? element('p', {}, s.detail) : null),
    tag ? element('em', {}, tag) : null);
}

function draw(v) {
  const c = $('body'), scrolled = c.querySelector('h1')?.textContent === v.title ? c.scrollTop : 0;
  c.dataset.kind = v.kind; c.replaceChildren(element('h1', {}, v.title)); if (v.sub) c.append(element('p', { class: 'sub' }, v.sub));
  if (v.kind === 'screen') c.append(element('ul', { class: 'rows' }, ...v.rows.map(f => row(f, f.type))));
  else {
    v.groups.forEach((g, i) => c.append(element('div', { class: 'group', 'data-e': g.status }, element('span', {}, g.title), element('span', { 'data-clock': i }, g.time)), element('ol', {}, ...g.steps.map(s => row(s, s.infers && s.status !== 'idle' ? 'infiere' : null)))));
    if (v.outside.length) c.append(element('ul', { class: 'outside' }, ...v.outside.map(s => row(s, null))));
  }
  c.scrollTop = scrolled;
  const target = c.querySelector('li[data-e="stopped"], li[data-e="active"]');
  if (target) { const r = target.getBoundingClientRect(), m = c.getBoundingClientRect(); if (r.bottom > m.bottom - 8 || r.top < m.top) target.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  const footer = $('footer'); footer.className = v.closing ? 'closing' : ''; footer.textContent = v.closing || NOTE[v.kind];

  $('actors').replaceChildren(...Object.entries(ACTORS).map(([k, q]) => element('div', { class: 'actor', 'data-e': v.actors[k], 'data-q': k },
    element('i', {}, icon(q.icon, rem(1.5))), element('b', {}, q.name), element('span', {}, ABSENT[v.actors[k]] || q.role))));
}

function paint() {
  const v = view(state, Date.now());
  const frozen = JSON.stringify(v, (k, x) => k === 'time' ? undefined : x);
  if (frozen !== painted) { painted = frozen; draw(v); }
  if (v.kind === 'process') {
    v.groups.forEach((g, i) => { const r = document.querySelector(`[data-clock="${i}"]`); if (r && r.textContent !== g.time) r.textContent = g.time; });
    $('status').textContent = (v.status === 'active' ? 'Trabajando ' : v.status === 'stopped' ? 'Frenó ' : 'Listo ') + v.time;
  } else $('status').textContent = '';
}

const stage = () => window.parent.umbraStage;
$('enlarge').append(icon('CornersOut', 17)); $('hide').append(icon('SidebarSimple', 17));
$('enlarge').hidden = !document.fullscreenEnabled && !window.parent.document.fullscreenEnabled;
$('enlarge').addEventListener('click', () => { Promise.resolve(stage()?.enlarge()).catch(() => {}); });
$('hide').addEventListener('click', () => stage()?.hide());

// The page around the panel loads at the same time and either one can be ready first, so it keeps trying until they meet.
let connected = false;
function connect() {
  if (connected || !stage()) return;
  connected = true;
  const { queue, current } = stage().connect(m => { state = applySignal(state, m); paint(); });
  for (const m of queue) state = applySignal(state, m);
  if (!queue.length && current) state = applySignal(state, { kind: 'screen', ...current });
}
addEventListener('resize', () => { painted = ''; paint(); });
connect(); paint(); setInterval(() => { connect(); paint(); }, 100);
