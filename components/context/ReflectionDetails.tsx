'use client';

import { useId, useRef, useState, type ReactNode } from 'react';
import { ArrowUpRight, ArrowsSplit, Eye, Footprints } from '@phosphor-icons/react';
import { DetailRail } from '@/components/layout/DetailRail';
import { Plate } from '@/components/portrait/Plate';
import styles from './Context.module.css';

export function ReflectionDetails({ evidence, alternative, trial, startWithTrial, count }: {
  evidence: ReactNode; alternative?: string; trial: string; startWithTrial: boolean; count: number;
}) {
  const [selected, setSelected] = useState<string | null>(startWithTrial ? 'trial' : null);
  const id = useId();
  const opener = useRef<HTMLButtonElement | null>(null);
  const views = [
    { key: 'sources', text: '¿De dónde sale?', hint: count === 1 ? 'Una respuesta' : count + ' respuestas', icon: ArrowsSplit, content: evidence },
    ...(alternative ? [{ key: 'alternative', text: 'Otra posibilidad', hint: 'Para contrastar', icon: Eye,
      content: <><Plate number={5} /><p>{alternative}</p></> }] : []),
    { key: 'trial', text: 'Qué podés probar', hint: 'Un paso concreto', icon: Footprints,
      content: <><Plate number={6} /><p>{trial}</p></> },
  ];
  const visible = views.find(view => view.key === selected);
  return <>
    <div className={styles.paths} role="group" aria-label="Explorar esta propuesta">
      {views.map(({ text, hint, icon: Icon, key }) => <button type="button" key={key}
        aria-controls={selected === key ? id : undefined} aria-expanded={selected === key}
        onClick={event => {
          opener.current = event.currentTarget;
          setSelected(selected === key ? null : key);
        }}>
        <span><Icon size={22} aria-hidden="true" /><ArrowUpRight size={16} aria-hidden="true" /></span>
        <span>{text}</span>
        <small>{hint}</small>
      </button>)}
    </div>
    {visible && <DetailRail key={visible.key} id={id} title={visible.key === 'sources' ? 'Respuestas de la entrevista' :
      visible.key === 'trial' ? 'Un paso para probar' : 'Una explicación alternativa'} close={() => {
      setSelected(null);
      opener.current?.focus({ preventScroll:true });
    }}>
      <div className={styles.evidence} data-view={visible.key} aria-live="polite">{visible.content}</div>
    </DetailRail>}
  </>;
}
