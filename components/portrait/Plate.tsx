'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import styles from './Portrait.module.css';
import sheets from './Engraving.module.css';

/** Original engravings. Nothing in the art represents a numerical score. */
export function Plate({ number, className = '' }: { number: number; className?: string }) {
  return <span aria-hidden="true" className={`${styles.plate} ${number < 4 ? sheets.first : sheets.second} ${className}`} style={{
    backgroundPosition: `${number % 2 ? '100%' : '0%'} ${number % 4 >= 2 ? '100%' : '0%'}`,
  }} />;
}

function Star({ x, y, size }: { x: number; y: number; size: number }) {
  return <g transform={`translate(${x} ${y}) scale(${size / 22})`}>
    <path d="M0 -16C1.3 -3 2.2 -2 11 0C2 1.5 1.3 3 0 16C-1.3 3 -2 1.5 -11 0C-2 -1.5 -1.3 -3 0 -16Z" fill="currentColor" />
  </g>;
}

export function Figure({ number, shift = 0, paired, paused = false }: { number: number; shift?: number; paired?: number; paused?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = box.current;
    const query = window.matchMedia?.('(pointer: fine) and (prefers-reduced-motion: no-preference)');
    if (!element || !query || paused) return;
    let frame = 0;
    const move = (event: PointerEvent) => {
      if (!query.matches || frame || event.pointerType !== 'mouse') return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        element.style.setProperty('--move-x', `${(event.clientX / window.innerWidth - .5) * 18}px`);
        element.style.setProperty('--move-y', `${(event.clientY / window.innerHeight - .5) * 15}px`);
      });
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => {
      window.removeEventListener('pointermove', move); cancelAnimationFrame(frame);
      element.style.removeProperty('--move-x'); element.style.removeProperty('--move-y');
    };
  }, [paused]);
  return <div className={styles.figure} ref={box} data-plate={number} data-pair={paired !== undefined} aria-hidden="true"
    style={{ '--shift': `${shift * 13 + number * 9}deg` } as CSSProperties}>
    <svg className={styles.sky} viewBox="0 0 520 520" fill="none">
      <circle cx="260" cy="257" r="217" stroke="currentColor" opacity=".22" strokeWidth=".8" />
      <circle cx="260" cy="257" r="227" stroke="currentColor" strokeDasharray=".8 7.33" strokeWidth="1.55" opacity=".5" />
      <g className={styles.eclipse}>
        <circle cx="461" cy="176" r="5" fill="currentColor" />
        <circle cx="59" cy="338" r="8.5" stroke="currentColor" />
        <circle cx="59" cy="338" r="3.5" fill="currentColor" />
        <Star x={155} y={66} size={18} />
        <Star x={353} y={453} size={12} />
      </g>
      <g className={styles.halo}>
        {Array.from({ length: 48 }, (_, i) => <path key={i} d={`M260 22v${i % 6 ? 4 : 11}`}
          transform={`rotate(${i * 7.5},260,257)`} stroke="currentColor" strokeWidth=".8" opacity={i % 6 ? .24 : .78} />)}
      </g>
    </svg>
    <div key={number} className={styles.ink}><Plate number={number} /></div>
    {paired !== undefined && <div key={`pair-${number}-${paired}`} className={styles.satellite}>
      <Plate number={paired} />
      <svg viewBox="0 0 184 184" className={styles.rim} fill="none">
        <circle cx="92" cy="92" r="90" stroke="currentColor" strokeWidth=".6" opacity=".4" />
        <circle cx="92" cy="92" r="84" stroke="currentColor" strokeDasharray=".8 7" strokeWidth="1" />
        <Star x={92} y={2} size={12} />
        <circle cx="28" cy="155" r="4" fill="currentColor" />
      </svg>
    </div>}
    <svg className={styles.spark} viewBox="0 0 520 520" fill="none">
      <Star x={78} y={136} size={12} />
      <Star x={448} y={354} size={19} />
      <Star x={468} y={332} size={7} />
    </svg>
  </div>;
}

// Six tiny pen illustrations act as a visual vocabulary on the two
// time questions. A choice retains its drawing and label in both places.
export function Stamp({ id }: { id: string }) {
  const rays = (x: number, y: number, length: number, count: number) =>
    Array.from({ length: count }, (_, i) => <path key={i} transform={`rotate(${i * (360/count)} ${x} ${y})`} d={`M${x} ${y-9}v-${i%2 ? length*0.55 : length}`} />);
  return <svg viewBox="0 0 52 46" width="49" height="44" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
    {id === 'make' && <g>
      <path d="M12 40c7-10 10-19 23-30M15 35C21 22 8 12 42 4c-5 6 0 14-9 20l-7 1 4 2q-7 6-15 8Z"/>
      <path d="m20 28 1-10m3 3 2-8m-3 13 9-5m-3-3 8-5M9 41c5-3 19 1 23-2" />
    </g>}
    {id === 'learn' && <g>
      <path d="M5 16q13-1 21 6 7-7 21-6v20q-13-1-21 5-8-6-21-5ZM26 22v18m4-16q6-4 13-4M9 20q8 .5 13 4m8 4q6-4 13-4M9 24q8 .5 13 4"/>
      <path fill="currentColor" d="M26 3c.5 5 1 7 6 8q-5 1-6 7-1-6-6-7 5-1 6-8Z" />
      <path d="m35 11 3-3m-22 3-3-3"/>
    </g>}
    {id === 'people' && <g>
      <circle cx="18" cy="23" r="15" /><circle cx="34" cy="23" r="15" />
      {[0,1,2,3,4,5,6].map(i => <path key={i} d={`M${24 - Math.sin(i * Math.PI / 6) * 4} ${15+i*3.25}l${4+Math.sin(i*Math.PI/6)*8} -4`} />)}
      <path d="M26 4v3m0 32v3"/>
    </g>}
    {id === 'rest' && <g>
      <path d="M30 5a17 17 0 1 0 11 26A17 17 0 0 1 30 5Z"/>
      <path d="M19 10C8 16 9 31 20 36M15 21q-1 6 3 9"/>
      <path fill="currentColor" d="M37 9q.3 7 6 7-6 1-6 7-1-6-6-7 6 0 6-7Z"/>
      <path d="M45 4v5m-2.5-2.5h5M8 33v4m-2-2h4"/>
    </g>}
    {id === 'move' && <g>
      <path d="M4 28c12-1 17-18 30-18q7 0 11 8c-8-5-14 1-13 7s7 11 15 10H5" />
      <path d="M6 31c14-2 14-14 27-18M12 33c11-5 9-9 18-14-5 4-5 10 0 14M11 39h31M18 42h16" />
      <circle cx="17" cy="11" r="3" />
    </g>}
    {id === 'alone' && <g>
      <g strokeWidth="1">{rays(26,22,11,32)}</g>
      <circle cx="26" cy="22" r="6.6" />
      <path d="M26 15.5a6.5 6.5 0 0 1 0 13Z" fill="currentColor"/>
    </g>}
  </svg>;
}
