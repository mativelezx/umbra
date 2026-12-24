'use client';

import { useId, useState } from 'react';
import { Path, Target } from '@phosphor-icons/react';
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
        <legend><Icon size={20} aria-hidden="true" />{title}</legend>
        <div>{labels.map((label, index) => <label key={label} className="pick">
          <input type="radio" className="hit" name={id + i} checked={!single && selected === Boolean(index)}
            onChange={() => i === 0 ? choose(Boolean(index), result) : choose(act, Boolean(index))} />{label}
        </label>)}</div>
      </fieldset>)}
    <button className="chip" type="button" aria-pressed={single} disabled={disabled}
      onClick={() => {
        setAct(null); setResult(null);
        onChange(single ? null : 'single');
      }}>No tengo otra ocasión para comparar</button>
    <p aria-live="polite" data-said={!!summary || undefined}>
      {single ? 'Seguimos con la situación que ya contaste.' : summary ??
        (act !== null ? 'Falta elegir cómo fue el resultado.' : result !== null ? 'Falta elegir qué hiciste.' : 'Elegí una respuesta en cada fila.')}
    </p>
  </div>;
}
