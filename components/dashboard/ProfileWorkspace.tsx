'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import type { PersonalContext } from '@/types';
import { useViewPreference } from '@/components/layout/WorkspaceViews';
import { WorkspaceLink as Link } from '@/components/layout/WorkspaceLink';
import { ArrowsIn, ArrowsOut, ArrowRight, Sun, Moon, BookOpen, ListChecks, CirclesFour, ArrowsSplit } from '@phosphor-icons/react';
import { chapterPlate } from '@/components/ui/ChapterPlate';
import { useAmbientMotion, MotionToggle } from '@/components/motion/AmbientMotion';
import { BrandMark } from '@/components/layout/BrandMark';
import { RailProvider } from '@/components/layout/DetailRail';
import { Walkthrough } from '@/components/education/Walkthrough';
import { DashboardIntro } from './DashboardIntro';
import styles from './DashboardExperience.module.css';

const SECTIONS = [
  { label: 'Tu cuestionario', short: 'Cuestionario', description: 'Cómo te describís vos', icon: ListChecks },
  { label: 'Tu lectura', short: 'Lectura', description: 'Una interpretación en cinco partes', icon: BookOpen },
  { label: 'Otras miradas', short: 'Miradas', description: 'Símbolos y modelo experimental', icon: CirclesFour },
  { label: 'Tu entrevista', short: 'Entrevista', description: 'Ideas y respuestas originales', icon: ArrowsSplit },
] as const;

/** Margins stay outside the 700px reading column, including in large type. */
function NightMargins({ chapter }: { chapter: number }) {
  const scene = useAmbientMotion();
  return <div className={styles.margins} data-playback={scene.motion} ref={scene.ref}>
    <div className={styles.horizon} aria-hidden="true" key={chapter} style={{ backgroundImage: `url("${chapterPlate(chapter)}")` }} />
    {Array.from({ length: 28 }, (_, i) => (
      <i key={i} aria-hidden="true" style={{
        [i % 2 ? 'left' : 'right']: `calc((50vw - 384px) * ${.05 + ((i * .239) % .88)})`,
        top: (12 + (i * 19.37) % 81) + '%',
        animationDelay: -(i * 1.5) + 's',
        animationDuration: 5 + (i % 7) * 1.4 + 's',
      }} />
    ))}
    <MotionToggle scene={scene} />
  </div>;
}

export function ProfileWorkspace({ hasReading = false, context, interview, questionnaire, reading, measurement, interpretation, letter, firstName }: { hasReading?: boolean; context?: PersonalContext; interview?: ReactNode; questionnaire: ReactNode; reading: ReactNode; measurement: ReactNode; interpretation: ReactNode; letter?: ReactNode; firstName?: string }) {
  // These stable IDs preserve the choice when a server refresh removes the interview.
  const order = interview ? [3, 0, 1, 2] : [0, 1, 2];
  const [remembered, setActive] = useViewPreference('tab', order[0]);
  const [openedReading, setOpenedReading] = useState(false);
  const active = !order.includes(remembered) || (remembered === 1 && !hasReading && !openedReading)
    ? order[0] : remembered;
  const [visited, setVisited] = useState([true, active === 1, active === 2, true]);
  const id = useId();
  const [rail, setRail] = useState<HTMLDivElement | null>(null);
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);
  const tabList = useRef<HTMLDivElement>(null);
  const [vertical, setVertical] = useState(false);
  useEffect(() => {
    const list = tabList.current;
    if (!list || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      const [first, second] = list.querySelectorAll('button');
      if (first && second) setVertical(first.offsetTop !== second.offsetTop);
    });
    observer.observe(list);
    return () => observer.disconnect();
  }, []);
  const activePanel = useRef<HTMLDivElement>(null);

  const [chapter] = useViewPreference('chapter', 0);
  const [night, setNight] = useViewPreference('night', true);
  const [focused, setFocused] = useState(false);
  const focusButton = useRef<HTMLButtonElement>(null);
  function changeFocus(value: boolean) {
    setFocused(value);
    requestAnimationFrame(() => {
      focusButton.current?.focus({ preventScroll: true });
      if (value) window.scrollTo?.({ top: 0, behavior: 'instant' });
      else tabs.current[1]?.closest('section')?.scrollIntoView?.({ block: 'nearest' });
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

  function focusSection() {
    activePanel.current?.focus({ preventScroll: true });
    activePanel.current?.scrollIntoView?.({ block: 'start', behavior: 'auto' });
  }

  return <div className={`open-spread ${styles.workspace}`} data-reader-focus={focused || undefined} data-section={active} data-night={focused && night || undefined}>
    {focused && night && <NightMargins chapter={chapter} />}
    <DashboardIntro setRail={setRail} context={context} onRead={focusSection} firstName={firstName} active={active}>
    <div className={`profile-tabs ${styles.tabs}`} ref={tabList} role="tablist"
      aria-orientation={vertical ? 'vertical' : 'horizontal'} aria-label="Secciones de tu perfil" data-current={order.indexOf(active)} data-count={order.length}>
      {order.map((index, position) => {
        const { label, short, description, icon: Icon } = SECTIONS[index];
        return <button key={label} type="button" ref={node => { tabs.current[index] = node; }} role="tab"
          aria-label={label} aria-describedby={`${id}-help-${index}`}
          id={`${id}-tab-${index}`} aria-controls={`${id}-panel-${index}`}
          aria-selected={active === index} tabIndex={active === index ? 0 : -1}
          onClick={() => selectSection(index)} onKeyDown={event => {
            const next = ['ArrowRight', 'ArrowDown'].includes(event.key) ? (position + 1) % order.length
              : ['ArrowLeft', 'ArrowUp'].includes(event.key) ? (position + order.length - 1) % order.length
                : event.key === 'Home' ? 0 : event.key === 'End' ? order.length - 1 : null;
            if (next !== null) {
              event.preventDefault();
              selectSection(order[next]);
              tabs.current[order[next]]?.focus();
            }
          }}>
          <Icon size={20} weight={active === index ? 'fill' : 'regular'} aria-hidden="true" />
          <span className={styles.full}>{label}</span><span className={styles.brief}>{short}</span>
          <span id={`${id}-help-${index}`} className={styles.tabHint}>{description}</span>
        </button>;
      })}
    </div>
    </DashboardIntro>
    <div className={`sheet-body ${styles.body}`}>
    {/* Mount the AI reading only on request, then preserve its state across tabs. */}
    {[questionnaire, reading, <div className={styles.exploration} key="exploration">
      {interpretation}
      <details className="activity-rationale">
        <summary>Ver el módulo experimental de ML</summary>
        <p className="my-4 text-sm text-text-2">ML significa aprendizaje automático. Acá podés ver qué intenta estimar el modelo a partir de la escritura y por qué hay cifras que quedan afuera.</p>
        {measurement}
      </details>
      <details className="activity-rationale">
        <summary>Seguir un ejemplo paso a paso</summary>
        <Walkthrough />
      </details>
      {letter && <div className={styles.letter}>{letter}</div>}
    </div>, interview].map((content, index) => !order.includes(index) ? null : <div key={index} data-section={index} ref={index === active ? activePanel : undefined} id={`${id}-panel-${index}`} role="tabpanel" aria-labelledby={`${id}-tab-${index}`} tabIndex={0} hidden={active !== index} className={`profile-panel ${styles.panel}`}>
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
      <RailProvider target={active === index && !focused ? rail : null}>{visited[index] ? content : null}</RailProvider>
    </div>)}
    <div className={styles.next}>
      <p>El cuestionario resume tus respuestas. Las interpretaciones son ideas que podés revisar.</p>
      <Link href="/plan">Ver actividades <ArrowRight size={17} aria-hidden="true" /></Link>
    </div>
    </div>
  </div>;
}
