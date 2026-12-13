'use client';

import { NightSky } from '@/components/motion/NightSky';

import type { ReactNode } from 'react';
import styles from './DashboardExperience.module.css';
import type { PersonalContext } from '@/types';
import { InterviewPortrait } from './InterviewPortrait';
import { ReflectionScene } from './ReflectionScene';

const captions = [
  'Cómo te describís en cinco aspectos de tu vida.',
  'Una lectura en cinco partes para comparar con tu experiencia.',
  'Símbolos, preguntas y límites del análisis de texto.',
  'Podés revisar cada idea y decidir qué retomar en el chat.',
];

export function DashboardIntro({ onRead, firstName, active, children, context, setRail }: {
  context?: PersonalContext;
  setRail: (element: HTMLDivElement | null) => void;
  onRead: () => void;
  firstName?: string;
  active: number;
  children: ReactNode;
}) {
  const greeting = <h1>Mi perfil{firstName && <span className="sr-only">, {firstName}</span>}</h1>;
  const canRead = active === 3 && context?.interview === 'available' &&
    context.sources.some(source => source.kind !== 'report' && source.answer);
  return (
    <section className={`ink-plate ink-stage ${styles.intro}`} aria-label="Cómo recorrer tu perfil">
      <NightSky />
      <div ref={setRail} className={styles.rail} />
      <div className={styles.illustrated}>
      {canRead ? <InterviewPortrait key={context.updatedAt} context={context} greeting={greeting} /> : <>
        <div className={styles.introCopy}>
          {greeting}
          <p>{captions[active]}</p>
        </div>
        <ReflectionScene active={active} onRead={onRead} />
      </>}
      </div>
      {children}
    </section>
  );
}
