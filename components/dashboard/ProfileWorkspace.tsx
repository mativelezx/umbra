'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { ArrowRight, ArrowsIn, ArrowsOut, Moon, Sun } from '@phosphor-icons/react';
import { useViewPreference } from '@/components/layout/WorkspaceViews';
import { WorkspaceLink as Link } from '@/components/layout/WorkspaceLink';
import { BrandMark } from '@/components/layout/BrandMark';
import { LampDisc } from '@/components/ui/Lamp';
import { Fold } from './Fold';
import styles from './Profile.module.css';

// Stable IDs preserve the choice when a server refresh removes the interview.
const SECTIONS = [
  { label: 'Tu cuestionario', short: 'Cuestionario', origin: 'Sale de una cuenta', figure: 'answering' },
  { label: 'Tu lectura', short: 'Lectura', origin: 'La propone la IA', figure: 'reading' },
  { label: 'Otras miradas', short: 'Miradas', origin: 'Son para imaginar', figure: 'imagining' },
  { label: 'Tu entrevista', short: 'Entrevista', origin: 'Lo dijiste vos', figure: 'talking' },
] as const;

/** One scale orders the screen, from what the person said to what somebody
 * else supposes. The further along, the softer the picture. */
export function ProfileWorkspace({ hasReading = false, withdrawn = false, interview, questionnaire, reading, measurement, interpretation, letter }: {
  hasReading?: boolean; interview?: ReactNode; questionnaire: ReactNode; reading: ReactNode;
  measurement: ReactNode; interpretation: ReactNode; letter?: ReactNode;
  /** The person set the interview aside, and the activities went with it. */
  withdrawn?: boolean;
}) {
  const order = interview ? [3, 0, 1, 2] : [0, 1, 2];
  const [remembered, setActive] = useViewPreference('tab', order[0]);
  const [openedReading, setOpenedReading] = useState(false);
  const active = !order.includes(remembered) || (remembered === 1 && !hasReading && !openedReading)
    ? order[0] : remembered;
  const [visited, setVisited] = useState([true, active === 1, active === 2, true]);
  const id = useId();
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);

  const [night, setNight] = useViewPreference('night', true);
  const [focused, setFocused] = useState(false);
  const focusButton = useRef<HTMLButtonElement>(null);
  function changeFocus(value: boolean) {
    setFocused(value);
    requestAnimationFrame(() => {
      focusButton.current?.focus({ preventScroll: true });
      window.scrollTo?.({ top: 0, behavior: 'instant' });
    });
  }
  useEffect(() => {
    if (!focused) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape' && !event.defaultPrevented && !document.querySelector('dialog[open], [aria-modal="true"]')) changeFocus(false);
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [focused]);

  function selectSection(index: number) {
    if (index === 1) setOpenedReading(true);
    if (window.scrollY > 80) window.scrollTo({ top: 0, behavior: 'instant' });
    setActive(index);
    setVisited(previous => previous.map((wasVisited, i) => wasVisited || i === index));
  }

  const panels = [questionnaire, reading, <div className={styles.views} key="views">
    {interpretation}
    <Fold title="El modelo que todavía no da cifras" hint="Un experimento de aprendizaje automático, aparte de tu perfil">{measurement}</Fold>
    {letter && <div className={styles.letter}>{letter}</div>}
  </div>, interview];

  return <div className={styles.profile} data-reader-focus={focused || undefined} data-section={active} data-night={focused && night || undefined}>
    <h1>Tu perfil, de lo que <b>dijiste</b> a lo que <span className={styles.soft}>se supone</span>.</h1>
    <div className={styles.tabs} role="tablist" aria-label="Secciones de tu perfil" data-current={order.indexOf(active)}
      data-count={order.length} data-yours={active === 3 || active === 0}>
      {order.map((index, position) => {
        const { label, short, origin, figure } = SECTIONS[index];
        return <button key={label} type="button" ref={node => { tabs.current[index] = node; }} role="tab"
          aria-label={label} aria-describedby={`${id}-help-${index}`}
          id={`${id}-tab-${index}`} aria-controls={`${id}-panel-${index}`}
          aria-selected={active === index} tabIndex={active === index ? 0 : -1}
          onClick={() => selectSection(index)} onKeyDown={event => {
            const next = event.key === 'ArrowRight' ? (position + 1) % order.length
              : event.key === 'ArrowLeft' ? (position + order.length - 1) % order.length
                : event.key === 'Home' ? 0 : event.key === 'End' ? order.length - 1 : null;
            if (next !== null) {
              event.preventDefault();
              selectSection(order[next]);
              tabs.current[order[next]]?.focus();
            }
          }}>
          <LampDisc figure={figure} className={styles.disc} />
          <span className={styles.name}><span>{label}</span><span>{short}</span></span>
          <span id={`${id}-help-${index}`} className={styles.origin}>{origin}</span>
        </button>;
      })}
    </div>
    {/* Mount the AI reading only on request, then preserve its state across tabs. */}
    {panels.map((content, index) => !order.includes(index) ? null : <div key={index} data-section={index}
      id={`${id}-panel-${index}`} role="tabpanel" aria-labelledby={`${id}-tab-${index}`} tabIndex={0} hidden={active !== index} className={styles.panel}>
      {index === 1 && <div className={styles.readerTools}>
        {focused && <>
          <BrandMark />
          <button type="button" aria-label={night ? 'Leer sobre papel' : 'Leer de noche'} onClick={() => setNight(!night)}>
            {night ? <><Sun size={18} aria-hidden="true" /> Papel</> : <><Moon size={18} aria-hidden="true" /> Noche</>}
          </button>
        </>}
        <button ref={focusButton} type="button" onClick={() => changeFocus(!focused)}>
          {focused ? <><ArrowsIn size={18} aria-hidden="true" /> Salir de lectura</> : <><ArrowsOut size={18} aria-hidden="true" /> Modo lectura</>}
        </button>
      </div>}
      {visited[index] ? content : null}
    </div>)}
    {!withdrawn && <Link className={styles.next} href="/plan"><span>¿Y ahora? <b>Probá algo de lo que sale de acá.</b></span><span className="act">Ver actividades <ArrowRight size={18} aria-hidden="true" /></span></Link>}
  </div>;
}
