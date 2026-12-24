'use client';

import { ArrowCounterClockwise, CaretDown, CaretUp, Plus } from '@phosphor-icons/react';
import type { RankingQuestion } from '@/types';
import styles from './Portrait.module.css';

/** Touching the options puts them in order. What is already placed moves up or
 * down without starting again. */
export function RankingPicks({ items, value, onChange, disabled }: {
  items: RankingQuestion['items']; value: string[]; onChange: (ids: string[]) => void; disabled?: boolean;
}) {
  function shift(order: number, distance: number) {
    const next = [...value];
    [next[order], next[order + distance]] = [next[order + distance], next[order]];
    onChange(next);
  }
  return <div>
    <ol className={`picks ${styles.order}`}>
      {[...value.flatMap(id => items.find(item => item.id === id) ?? []), ...items.filter(item => !value.includes(item.id))].map((item, i) => {
        const chosen = value.includes(item.id);
        return <li key={item.id}>
          <button type="button" className="pick" aria-pressed={chosen} disabled={disabled}
            onClick={() => onChange(chosen ? value.filter(id => id !== item.id) : [...value, item.id])}>
            <span>{chosen ? i + 1 : <Plus size={16} aria-hidden="true" />}</span>{item.label}</button>
          {chosen && <div>
            <button type="button" aria-label={`Subir ${item.label}`} disabled={disabled || i === 0} onClick={() => shift(i, -1)}><CaretUp size={18} aria-hidden="true" /></button>
            <button type="button" aria-label={`Bajar ${item.label}`} disabled={disabled || i === value.length - 1} onClick={() => shift(i, 1)}><CaretDown size={18} aria-hidden="true" /></button>
          </div>}
        </li>;
      })}
    </ol>
    <div className={styles.helper}>
      <span role="status">{value.length === items.length ? 'Orden completo' : `${value.length} de ${items.length} en orden`}</span>
      <button type="button" className="text-act" onClick={() => onChange([])} disabled={disabled || !value.length}><ArrowCounterClockwise size={18} aria-hidden="true" />Reordenar</button>
    </div>
  </div>;
}
