'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { useViewPreference } from '@/components/layout/WorkspaceViews';
import Link from 'next/link';
import { ArrowsIn, ArrowsOut, ArrowRight, BookOpen, ListChecks, CirclesFour, Footprints } from '@phosphor-icons/react';
import { DashboardIntro } from './DashboardIntro';
import styles from './DashboardExperience.module.css';

const SECTIONS = [
  { label: 'Tu cuestionario', description: 'Cómo te describís vos', icon: ListChecks },
  { label: 'Tu lectura', description: 'Interpretación generada por IA', icon: BookOpen },
  { label: 'Otras miradas', description: 'Interpretación y modelo experimental', icon: CirclesFour },
] as const;

export function ProfileWorkspace({ hasReading = false, questionnaire, reading, measurement, interpretation, firstName }: { hasReading?: boolean; questionnaire: ReactNode; reading: ReactNode; measurement: ReactNode; interpretation: ReactNode; firstName?: string }) {
  const [remembered, setActive] = useViewPreference('tab', 0);
  // Never start a new generation just because a previous visit had a reading.
  const [openedReading, setOpenedReading] = useState(false);
  const active = remembered === 1 && !hasReading && !openedReading ? 0 : remembered;
  const [visited, setVisited] = useState([true, active === 1, active === 2]);
  const id = useId();
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);
  const readingPanel = useRef<HTMLDivElement>(null);

  const [focused, setFocused] = useState(false);
  const focusButton = useRef<HTMLButtonElement>(null);
  function changeFocus(value: boolean) {
    setFocused(value);
    requestAnimationFrame(() => {
      focusButton.current?.focus({ preventScroll: true });
      focusButton.current?.scrollIntoView?.({ block: 'start' });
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
    setActive(index);
    setVisited(previous => previous.map((wasVisited, i) => wasVisited || i === index));
  }

  function enterReading() {
    selectSection(0);
    requestAnimationFrame(() => {
      readingPanel.current?.focus({ preventScroll: true });
      readingPanel.current?.scrollIntoView?.({ block: 'start', behavior: 'auto' });
    });
  }

  return <div className={styles.workspace} data-reader-focus={focused || undefined}>
    <DashboardIntro onRead={enterReading} firstName={firstName} />
    <div className={`profile-tabs ${styles.tabs}`} role="tablist" aria-label="Explorar el resultado">
      {SECTIONS.map(({ label, description, icon: Icon }, index) => <button key={label} type="button" ref={node => { tabs.current[index] = node; }} role="tab" aria-label={label} aria-describedby={`${id}-help-${index}`} id={`${id}-tab-${index}`} aria-controls={`${id}-panel-${index}`} aria-selected={active === index} tabIndex={active === index ? 0 : -1} onClick={() => selectSection(index)} onKeyDown={event => {
        const next = event.key === 'ArrowRight' ? (index + 1) % 3 : event.key === 'ArrowLeft' ? (index + 2) % 3 : event.key === 'Home' ? 0 : event.key === 'End' ? 2 : null;
        if (next !== null) { event.preventDefault(); selectSection(next); tabs.current[next]?.focus(); }
      }}><Icon size={24} aria-hidden="true" /><span>{label}<span id={`${id}-help-${index}`} className={styles.tabDescription}>{description}</span></span></button>)}
    </div>
    {/* Mount the AI reading only on request, then preserve its state across tabs. */}
    {[questionnaire, reading, <div key="exploration">{interpretation}<details className="activity-rationale mt-8"><summary>Ver el módulo experimental de ML</summary>{measurement}</details></div>].map((content, index) => <div key={index} ref={index === 0 ? readingPanel : undefined} id={`${id}-panel-${index}`} role="tabpanel" aria-labelledby={`${id}-tab-${index}`} tabIndex={0} hidden={active !== index} className={`profile-panel ${styles.panel}`}>
      {index === 1 && <div className={styles.readerTools}>
        <button ref={focusButton} type="button" onClick={() => changeFocus(!focused)}>
          {focused ? <><ArrowsIn size={18} aria-hidden="true" /> Salir de lectura</> : <><ArrowsOut size={18} aria-hidden="true" /> Modo lectura</>}
        </button>
      </div>}
      {visited[index] ? content : null}
    </div>)}
    <Link href="/plan" className={styles.next}><Footprints size={30} aria-hidden="true" /><span><strong>Ver actividades</strong><span>Elegí algo que quieras explorar y probá un paso concreto.</span></span><ArrowRight size={24} aria-hidden="true" /></Link>
  </div>;
}
