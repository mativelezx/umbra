'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { useViewPreference } from '@/components/layout/WorkspaceViews';
import Link from 'next/link';
import { ArrowsIn, ArrowsOut, ArrowRight, Sun, Moon, BookOpen, ListChecks, CirclesFour, CaretRight } from '@phosphor-icons/react';
import { chapterPlate } from '@/components/ui/ChapterPlate';
import { useAmbientMotion, MotionToggle } from '@/components/motion/AmbientMotion';
import { BrandMark } from '@/components/layout/BrandMark';
import { Walkthrough } from '@/components/education/Walkthrough';
import { DashboardIntro } from './DashboardIntro';
import styles from './DashboardExperience.module.css';

const SECTIONS = [
  { label: 'Tu cuestionario', description: 'Cómo te describís vos', icon: ListChecks },
  { label: 'Tu lectura', description: 'Una propuesta y sus fuentes', icon: BookOpen },
  { label: 'Otras miradas', description: 'Interpretación y modelo experimental', icon: CirclesFour },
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

export function ProfileWorkspace({ hasReading = false, hasReflection = false, questionnaire, reading, measurement, interpretation, letter, firstName }: { hasReading?: boolean; hasReflection?: boolean; questionnaire: ReactNode; reading: ReactNode; measurement: ReactNode; interpretation: ReactNode; letter?: ReactNode; firstName?: string }) {
  const [remembered, setActive] = useViewPreference('tab', 0);
  // Never start a new generation just because a previous visit had a reading.
  const [openedReading, setOpenedReading] = useState(false);
  const active = remembered === 1 && !hasReading && !hasReflection && !openedReading ? 0 : remembered;
  const [visited, setVisited] = useState([true, active === 1, active === 2]);
  const id = useId();
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);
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

  return <div className={`open-spread ${styles.workspace}`} data-reader-focus={focused || undefined} data-night={focused && night || undefined}>
    {focused && night && <NightMargins chapter={chapter} />}
    <DashboardIntro onRead={focusSection} firstName={firstName} active={active}>
    <div className={`profile-tabs ${styles.tabs}`} role="tablist" aria-label="Explorar el resultado">
      {SECTIONS.map(({ label, description, icon: Icon }, index) => <button key={label} type="button" ref={node => { tabs.current[index] = node; }} role="tab" aria-label={label} aria-describedby={`${id}-help-${index}`} id={`${id}-tab-${index}`} aria-controls={`${id}-panel-${index}`} aria-selected={active === index} tabIndex={active === index ? 0 : -1} onClick={() => selectSection(index)} onKeyDown={event => {
        const next = ['ArrowRight', 'ArrowDown'].includes(event.key) ? (index + 1) % 3 : ['ArrowLeft', 'ArrowUp'].includes(event.key) ? (index + 2) % 3 : event.key === 'Home' ? 0 : event.key === 'End' ? 2 : null;
        if (next !== null) { event.preventDefault(); selectSection(next); tabs.current[next]?.focus(); }
      }}><Icon size={20} weight={active === index ? 'fill' : 'regular'} aria-hidden="true" /><span>{label}<span id={`${id}-help-${index}`} className={styles.tabDescription}>{description}</span></span><CaretRight className={styles.pointer} size={15} aria-hidden="true" /></button>)}
    </div>
    </DashboardIntro>
    <div className={`sheet-body ${styles.body}`}>
    {/* Mount the AI reading only on request, then preserve its state across tabs. */}
    {[<div key="questionnaire">
      {hasReflection && <button type="button" className="mb-5 flex min-h-11 items-center gap-2 text-sm font-medium underline underline-offset-4"
        onClick={() => { selectSection(1); tabs.current[1]?.focus(); }}>
        Ver la idea que salió de mi entrevista <ArrowRight size={17} aria-hidden="true" />
      </button>}
      {questionnaire}
    </div>, reading, <div className={styles.exploration} key="exploration">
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
    </div>].map((content, index) => <div key={index} ref={index === active ? activePanel : undefined} id={`${id}-panel-${index}`} role="tabpanel" aria-labelledby={`${id}-tab-${index}`} tabIndex={0} hidden={active !== index} className={`profile-panel ${styles.panel}`}>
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
    <div className={styles.next}>
      <p>El cuestionario y la interpretación de IA se muestran por separado. Umbra no ofrece una evaluación clínica.</p>
      <Link href="/plan">Ver actividades <ArrowRight size={17} aria-hidden="true" /></Link>
    </div>
    </div>
  </div>;
}
