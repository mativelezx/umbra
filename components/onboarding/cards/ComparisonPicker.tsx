'use client';

import { useId, useState } from 'react';
import { Check, Path, Target } from '@phosphor-icons/react';
import { comparison } from '@/lib/onboarding/contrast';
import styles from './ComparisonPicker.module.css';

/** Two small decisions map to a single confirmed label. The actual answer
 * submitted to the server is read back before the person continues. */
export function ComparisonPicker({ value, onChange, disabled = false }: {
  value: string | null; onChange: (choice: string | null) => void; disabled?: boolean;
}) {
  const id = useId();
  const [act, setAct] = useState<boolean | null>(!value || value === 'single' ? null : value === 'action' || value === 'both');
  const [result, setResult] = useState<boolean | null>(!value || value === 'single' ? null : value === 'result' || value === 'both');
  const single = value === 'single';
  function choose(first: boolean | null, second: boolean | null) {
    setAct(first);
    setResult(second);
    onChange(first === null || second === null ? null
      : first ? (second ? 'both' : 'action') : second ? 'result' : 'neither');
  }
  const groups = [
    { title: '¿Qué hiciste?', Icon: Path, labels: ['Algo parecido', 'Algo distinto'], selected: act },
    { title: '¿Cómo fue el resultado?', Icon: Target, labels: ['Parecido', 'Distinto'], selected: result },
  ];
  const summary = comparison.options.find(option => option.id === value)?.label;
  return <div className={styles.picker}>
    {groups.map(({ title, Icon, labels, selected }, i) =>
      <fieldset key={title} disabled={disabled}>
        <legend><Icon size={17} aria-hidden="true" />{title}</legend>
        <div>{labels.map((label, index) =>
          <label key={label}>
            <input type="radio" name={id + i} checked={!single && selected === Boolean(index)}
              onChange={() => i === 0 ? choose(Boolean(index), result) : choose(act, Boolean(index))} />
            <span>{label}<Check size={16} aria-hidden="true" /></span>
          </label>)}</div>
      </fieldset>)}
    <button className={styles.skip} type="button" aria-pressed={single} disabled={disabled}
      onClick={() => {
        setAct(null); setResult(null);
        onChange(single ? null : 'single');
      }}>
      <span aria-hidden="true">{single && <Check size={15} />}</span>No tengo otra ocasión para comparar
    </button>
    <p aria-live="polite" className={styles.summary} data-ready={!!summary}>
      {single ? 'Seguimos con la situación que ya contaste.' : summary ??
        (act !== null ? 'Falta elegir cómo fue el resultado.' : result !== null ? 'Falta elegir qué hiciste.' : 'Podés elegir una respuesta en cada fila.')}
    </p>
  </div>;
}
