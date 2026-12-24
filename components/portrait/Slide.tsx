'use client';

import type { ReactNode } from 'react';
import styles from './Portrait.module.css';

interface SlideProps {
  /** The five positions in words, from one end to the other. */
  names: readonly string[];
  value: number | null;
  onChange: (value: number) => void;
  blank: string;
  /** Shortcuts under the line: one end, the middle and the other end. */
  marks: readonly [string, string, string];
  ends?: readonly [ReactNode, ReactNode];
  label?: string;
  labelledBy?: string;
  disabled?: boolean;
}

/** Five positions between two ends. The knob is blank until somebody moves it;
 * from then on the place it marks belongs to them. */
export function Slide({ names, value, onChange, blank, marks, ends, label, labelledBy, disabled }: SlideProps) {
  const said = value === null ? undefined : names[value / 25];
  return <div className={styles.scale}>
    <output aria-live="polite" data-said={!!said || undefined}>{said ?? blank}</output>
    <div className={styles.slide}>
      {ends?.[0]}
      <div>
        <div aria-hidden="true">{names.map(name => <i key={name} />)}</div>
        <input type="range" min={0} max={100} step={25} value={value ?? 50} data-blank={value === null} disabled={disabled}
          aria-label={label} aria-labelledby={labelledBy} aria-valuetext={said ?? 'Sin elegir'}
          onChange={event => onChange(event.currentTarget.valueAsNumber)} onClick={event => onChange(event.currentTarget.valueAsNumber)}
          onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onChange(event.currentTarget.valueAsNumber); } }} />
      </div>
      {ends?.[1]}
    </div>
    <div className={styles.labels}>{marks.map((mark, i) =>
      <button type="button" className="chip" key={mark} disabled={disabled} onClick={() => onChange(i * 50)} aria-pressed={value === i * 50}>{mark}</button>)}</div>
  </div>;
}
