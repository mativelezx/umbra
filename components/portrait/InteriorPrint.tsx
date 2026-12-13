'use client';

import type { CSSProperties } from 'react';
import { MotionToggle, useAmbientMotion } from '@/components/motion/AmbientMotion';
import styles from './InteriorPrint.module.css';
import sheets from './Engraving.module.css';

const subjects = {
  portrait: ['interior', 0],
  book: ['interior', 1],
  fox: ['interior', 2],
  swallows: ['interior', 3],
  bridge: ['first', 1],
  key: ['first', 2],
  moth: ['first', 3],
  eye: ['second', 1],
  path: ['second', 2],
  bloom: ['second', 3],
} as const;
export type InteriorSubject = keyof typeof subjects;

/** An illustration marks the current section. The dial carries no score. */
export function InteriorPrint({ subject, phase = 0, className = '', action }: {
  subject: InteriorSubject;
  phase?: number;
  className?: string;
  action?: { label: string; onClick: () => void };
}) {
  const scene = useAmbientMotion();
  const [sheet, cell] = subjects[subject];
  const art = <span className={styles.paper} aria-hidden="true" style={{ '--phase': `${phase * 42}deg` } as CSSProperties}>
    <svg className={styles.etching} viewBox="0 0 400 400" fill="none" stroke="currentColor">
      <circle cx="200" cy="200" r="175" opacity=".22" strokeWidth=".7" />
      <circle cx="200" cy="200" r="183" opacity=".58" strokeWidth="1.3" strokeDasharray=".8 7.4" />
      <g className={styles.arc}>
        <path d="M25 200A175 175 0 0 1 200 25M375 200A175 175 0 0 1 363 264" strokeWidth=".8" opacity=".56"/>
        <path d="M200 9v14M200 377v14M9 200h14M377 200h14" strokeWidth=".75"/>
        <circle cx="200" cy="25" r="4" fill="currentColor"/>
        <circle cx="363" cy="264" r="6" fill="var(--paper,white)" />
        <circle cx="363" cy="264" r="2" fill="currentColor" />
        <path d="m54 107 3 8 7 2-7 2-3 9-2-9-8-2 8-2Z" fill="currentColor" stroke="none"/>
      </g>
    </svg>
    <span key={subject} data-sheet={sheet} data-subject={subject} className={`${styles.subject} ${sheet === 'interior' ? '' : sheets[sheet]}`}
      style={{ backgroundPosition: `${cell % 2 ? '100%' : '0%'} ${cell > 1 ? '100%' : '0%'}` }} />
    <svg viewBox="0 0 400 400" className={styles.glint} fill="currentColor">
      <path d="M319 69q1 12 8 13-7 1-8 13-1-12-8-13 7-1 8-13ZM331 58q0 6 4 7-4 1-4 7-1-6-5-7 4-1 5-7Z"/>
      <circle cx="50" cy="289" r="2" />
    </svg>
  </span>;
  return <div ref={scene.ref} className={`${styles.frame} ${className}`} data-scene-motion={scene.motion}>
    {action ? <button type="button" className={styles.jump} aria-label={action.label} onClick={action.onClick}>{art}</button> : art}
    <MotionToggle scene={scene} className={styles.pause} />
  </div>;
}
