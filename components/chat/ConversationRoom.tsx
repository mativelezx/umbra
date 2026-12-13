'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { CaretDown, Check, NotePencil, SidebarSimple } from '@phosphor-icons/react';
import { RailProvider } from '@/components/layout/DetailRail';
import { useViewPreference } from '@/components/layout/WorkspaceViews';
import { BrandMark } from '@/components/layout/BrandMark';
import { DailyChatHeader } from '@/components/today/DailyChat';
import { CrisisBanner } from './CrisisBanner';
import { AUTONOMY_OPTIONS, type AutonomyMode } from './AutonomyDial';

export function ConversationRoom({ daily, empty, history, onNew, example = false, children, actions }: {
  daily: boolean;
  empty: boolean;
  history: (close: () => void) => ReactNode;
  onNew: () => void;
  example?: boolean;
  children: ReactNode;
  actions?: ReactNode;
}) {
  const [desktop, setDesktop] = useState(false);
  const [folded, fold] = useViewPreference('historyFolded',false);
  const [drawer, showDrawer] = useState(false);
  const [rail,setRail] = useState<HTMLDivElement | null>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const id = useId();
  const wide = !daily && desktop;
  const visible = wide ? !folded : drawer;
  useEffect(() => {
    const update = () => {
      setDesktop(window.innerWidth >= 1024);
      if (!daily && window.innerWidth >= 1024) showDrawer(false);
    };
    update();
    window.addEventListener('resize',update);
    return () => window.removeEventListener('resize',update);
  }, [daily]);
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
  return <div className={daily ? 'daily-stream' : 'chat-experience'} data-history={visible}
    data-empty={empty} data-example={example || undefined}
    onKeyDown={event => {
      if (event.key === 'Escape' && drawer && !event.defaultPrevented && !(event.target as HTMLElement).closest('dialog')) {
        event.preventDefault();
        close();
      }
    }}>
    {daily && <DailyChatHeader historyRef={toggle} historyId={id} onHistory={() => showDrawer(!drawer)} historyOpen={drawer} />}
    <div className={daily ? 'daily-surface' : 'chat-layout'}>
      <div id={id} hidden={!visible} className="chat-index">
        {visible && history(close)}
      </div>
      <div className="chat-main">
        {!daily && <header className="chat-bar">
          <button ref={toggle} type="button" aria-label="Tus conversaciones" aria-expanded={visible}
            aria-controls={id} title={visible ? 'Ocultar historial' : 'Mostrar historial'}
            onClick={() => wide ? fold(!folded) : showDrawer(!drawer)}>
            <SidebarSimple size={21} weight={visible ? 'duotone' : 'regular'} aria-hidden="true" />
          </button>
          <h1>Chat</h1>
          {example && <span className="chat-sample">Ejemplo de Ana · Sin IA en vivo</span>}
          <div className="chat-bar-actions">
            {actions}
            {!visible && <button type="button" aria-label="Nuevo chat" title="Nuevo chat" onClick={start}><NotePencil size={20} /></button>}
          </div>
        </header>}
        <div className="chat-reading-surface" hidden={drawer && !wide}>
          <RailProvider target={daily ? null : rail} minimum={1100}>{children}</RailProvider>
        </div>
        {!daily && <CrisisBanner />}
      </div>
      {!daily && <div className="chat-room-rail" ref={setRail} />}
    </div>
  </div>;
}

export function ChatWelcome() {
  return <div className="chat-opening"><BrandMark /><h2>¿Qué tenés en mente?</h2></div>;
}

/** The mode is a writing preference. It never selects a different model. */
export function ModePicker({ value, onChange, example = false }: {
  value: AutonomyMode; onChange: (value: AutonomyMode) => void; example?: boolean;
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
  const helpers = {mirror:'Muestra lo que contó Ana.', guide:'Relaciona respuestas y propone una pregunta.', challenge:'Sugiere otra explicación posible.'};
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
      <p>Cómo querés conversar</p>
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
        <span>{option.label}<small>{example ? helpers[option.value] : option.helper}</small></span>
        {option.value === value && <Check size={17} aria-hidden="true" />}
      </button>)}
    </div>
  </div>;
}
