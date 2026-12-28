'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { CaretDown, Check, NotePencil, SidebarSimple } from '@phosphor-icons/react';
import { RailProvider } from '@/components/layout/DetailRail';
import { useViewPreference } from '@/components/layout/WorkspaceViews';
import { CrisisBanner } from './CrisisBanner';
import { AUTONOMY_OPTIONS, type AutonomyMode } from './AutonomyDial';

export function ConversationRoom({ empty, history, onNew, example = false, exampleBadge, memory, children, actions }: {
  empty: boolean;
  history: (close: () => void) => ReactNode;
  onNew: () => void;
  example?: boolean;
  exampleBadge?: string;
  /** What the assistant can read right now. It stands beside the thread. */
  memory?: ReactNode;
  children: ReactNode;
  actions?: ReactNode;
}) {
  const [wide, setWide] = useState(false);
  const [folded, fold] = useViewPreference('historyFolded',true);
  const [drawer, showDrawer] = useState(false);
  const [rail,setRail] = useState<HTMLDivElement | null>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const id = useId();
  const visible = wide ? !folded : drawer;
  useEffect(() => {
    const update = () => {
      setWide(window.innerWidth >= 1024);
      if (window.innerWidth >= 1024) showDrawer(false);
    };
    update();
    window.addEventListener('resize',update);
    return () => window.removeEventListener('resize',update);
  }, []);
  useEffect(() => {
    if (drawer && !wide) {
      document.getElementById(id)?.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true });
    }
  }, [drawer, id, wide]);
  const close = () => {
    if (!wide) { showDrawer(false); toggle.current?.focus({ preventScroll:true }); }
  };
  const start = () => {
    close();
    onNew();
    requestAnimationFrame(() => document.getElementById('chat-input')?.focus({ preventScroll:true }));
  };
  return <div className="chat-experience" data-history={visible} data-empty={empty} data-example={example || undefined}
    onKeyDown={event => {
      if (event.key === 'Escape' && drawer && !event.defaultPrevented && !(event.target as HTMLElement).closest('dialog')) {
        event.preventDefault();
        close();
      }
    }}>
    <div className="chat-layout">
      <div id={id} hidden={!visible} className="chat-index">
        {visible && history(close)}
      </div>
      <div className="chat-main">
        <header className="chat-bar">
          <button ref={toggle} type="button" aria-label="Tus conversaciones" aria-expanded={visible}
            aria-controls={id} title={visible ? 'Ocultar conversaciones' : 'Ver tus conversaciones'}
            onClick={() => wide ? fold(!folded) : showDrawer(!drawer)}>
            <SidebarSimple size={22} weight={visible ? 'fill' : 'regular'} aria-hidden="true" />
          </button>
          <h1>Chat</h1>
          {example && <span className="chat-sample">{exampleBadge ?? 'Ejemplo de Ana · IA en vivo'}</span>}
          <div className="chat-bar-actions">
            {actions}
            {!empty && !drawer && <button type="button" aria-label="Nuevo chat" title="Nuevo chat" onClick={start}><NotePencil size={22} aria-hidden="true" /></button>}
          </div>
        </header>
        <div className="chat-reading-surface" hidden={drawer && !wide}>
          {/* With the list open the column needs a wider window (conversation.css). */}
          <RailProvider target={rail} minimum={visible ? 1301 : 1100}>{children}</RailProvider>
        </div>
        <CrisisBanner />
      </div>
      <aside className="chat-room-rail" aria-label="Qué puede leer el chat">
        <div ref={setRail} />
        {memory}
      </aside>
    </div>
  </div>;
}

export function ChatWelcome() {
  return <div className="chat-opening"><h2>¿Qué tenés <b>en mente?</b></h2></div>;
}

/** The mode is a writing preference. It never selects a different model. */
export function ModePicker({ value, onChange }: {
  value: AutonomyMode; onChange: (value: AutonomyMode) => void;
}) {
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (!container.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown',outside);
    container.current?.querySelector<HTMLButtonElement>('[aria-checked="true"]')?.focus({preventScroll:true});
    return () => document.removeEventListener('pointerdown',outside);
  }, [open]);
  function close() {
    setOpen(false);
    trigger.current?.focus({preventScroll:true});
  }
  const selected = AUTONOMY_OPTIONS.find(option => option.value === value)!;
  return <div ref={container} className="chat-picker"
    onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}
    onKeyDown={event => {
      if (event.key === 'Escape' && open) { event.preventDefault(); close(); }
    }}>
    <button type="button" ref={trigger} aria-expanded={open} aria-controls={id} title="Elegir modo de conversación"
      aria-label={'Modo de conversación, ' + selected.label} onClick={() => setOpen(!open)}>
      {selected.label}<CaretDown size={15} aria-hidden="true" />
    </button>
    <div className="chat-mode-options" hidden={!open} id={id} role="radiogroup" aria-label="Modo de conversación">
      <p>Cómo querés que te responda</p>
      {AUTONOMY_OPTIONS.map((option,index) => <button key={option.value} role="radio" aria-checked={option.value === value}
        type="button" tabIndex={option.value === value ? 0 : -1}
        onKeyDown={event => {
          const offset = ['ArrowDown','ArrowRight'].includes(event.key) ? 1 : ['ArrowUp','ArrowLeft'].includes(event.key) ? -1 : 0;
          if (!offset) return;
          event.preventDefault();
          const next = (index + AUTONOMY_OPTIONS.length + offset) % AUTONOMY_OPTIONS.length;
          onChange(AUTONOMY_OPTIONS[next].value);
          event.currentTarget.parentElement?.querySelectorAll('button')[next].focus();
        }}
        onClick={() => { onChange(option.value); close(); }}>
        <span>{option.label}<small>{option.helper}</small></span>
        {option.value === value && <Check size={17} aria-hidden="true" />}
      </button>)}
    </div>
  </div>;
}
