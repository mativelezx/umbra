import type { CSSProperties } from 'react';
import styles from './DotScale.module.css';

/** Six answers over the scale from 1 to 5, one dot each. Dots pile up in the
 * order given; the one in `mark` goes on top, so it is seen when it moves. */
export function DotScale({ values, mark, className = '' }: { values: readonly number[]; mark?: number; className?: string }) {
  const places = values.map((value, i) => i === mark
    ? values.filter((other, j) => j !== mark && other === value).length
    : values.filter((other, j) => j < i && j !== mark && other === value).length);
  return <span className={`${styles.scale} ${className}`} aria-hidden="true">
    <span>{values.map((value, i) => <i key={i} data-mark={i === mark || undefined} style={{ '--x': value, '--y': places[i] } as CSSProperties} />)}</span>
    <span>{[1, 2, 3, 4, 5].map(value => <small key={value}>{value}</small>)}</span>
  </span>;
}
