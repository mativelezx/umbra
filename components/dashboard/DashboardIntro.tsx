'use client';

import type { ReactNode } from 'react';
import styles from './DashboardExperience.module.css';
import { ReflectionScene } from './ReflectionScene';

const captions = [
  'Tus respuestas describen cómo te ves hoy. Podés explorar cada aspecto a tu ritmo.',
  'La IA interpreta lo que escribiste. Compará cada idea con algo que te haya pasado.',
  'Las imágenes de Jung y el modelo de texto son exploratorios. No definen quién sos.',
];

export function DashboardIntro({ onRead, firstName, active, children }: {
  onRead: () => void;
  firstName?: string;
  active: number;
  children: ReactNode;
}) {
  return (
    <section className={`ink-plate ${styles.intro}`} aria-label="Cómo recorrer tu resultado">
      <div className={styles.introCopy}>
        <h1>Mi resultado</h1>
        <p>{firstName ? `${firstName}, ${captions[active][0].toLocaleLowerCase('es')}${captions[active].slice(1)}` : captions[active]}</p>
      </div>
      <ReflectionScene active={active} onRead={onRead} />
      {children}
    </section>
  );
}
