'use client';

import type { Ref } from 'react';
import { ArrowBendDownRight, ArrowsOutSimple, ChatCircle, ClockCounterClockwise, Plus } from '@phosphor-icons/react';
import { WorkspaceLink as Link } from '@/components/layout/WorkspaceLink';
import { Plate } from '@/components/portrait/Plate';
import styles from './Today.module.css';

export function DailyChatHeader({ onHistory, historyOpen, historyRef, historyId, onNew }: {
  historyRef?: Ref<HTMLButtonElement>; historyId?: string;
  onHistory?: () => void; historyOpen?: boolean; onNew?: () => void;
}) {
  return <header className={styles.chatHeader}>
    <h2><ChatCircle size={22} aria-hidden="true" /> Chat</h2>
    {onHistory && <button type="button" ref={historyRef} aria-controls={historyId} onClick={onHistory} aria-expanded={historyOpen}>
      <ClockCounterClockwise size={17} aria-hidden="true" />{historyOpen ? 'Volver al chat' : 'Historial'}
    </button>}
    {onNew && <button type="button" onClick={onNew}><Plus size={17} aria-hidden="true" /> Nueva charla</button>}
    <Link href="/chat" aria-label="Abrir chat completo" title="Abrir chat completo"><ArrowsOutSimple size={19} /></Link>
  </header>;
}

export function DailyGreeting() {
  return <div className={styles.greeting}>
    <Plate number={1} />
    <h3>¿Qué tenés en mente?</h3>
    <p>Contá algo que te pasó o traé una pregunta.</p>
  </div>;
}

export function DailySuggestion({ activity, finished, pick }: { activity?: string; finished?: boolean; pick: (draft: string) => void }) {
  if (!activity) return null;
  const draft = finished ? `Probé «${activity}». Lo que me llamó la atención fue ` : `Quiero hablar de «${activity}». `;
  return <button className={styles.suggestion} type="button" onClick={() => pick(draft)}>
    <ArrowBendDownRight size={17} aria-hidden="true" /> {finished ? 'Contar cómo me fue' : 'Hablar de esta actividad'}
  </button>;
}
