'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';
import { ArrowLeft, Info, X } from '@phosphor-icons/react';
import { Room } from '@/components/layout/Room';
import { portraitTopics } from '@/lib/onboarding/portrait';
import { StepDetails } from '@/components/ui/StepDetails';
import type { FigureName, PortraitView, StepName } from '@/types';
import { TopicIcon } from './TopicIcon';
import styles from './Portrait.module.css';

type FrameProps = {
  children: ReactNode;
  /** Position among the eight topics, or -1 outside of them. */
  index?: number;
  number?: number;
  total?: number;
  /** An older interview may end before its limit. */
  atMost?: boolean;
  view?: PortraitView;
  /** Screens that are not a question say what the scene shows. */
  label?: string;
  title?: ReactNode;
  figure?: FigureName;
  history?: boolean;
  extra?: ReactNode;
  completed?: number;
  /** Topics the person went past without writing. They stay on paper. */
  blanks?: number[];
  onPick?: (step: number) => void;
  onBack?: () => void;
  info: ReactNode;
  /** With an account the five rows come first and `info` goes under them. */
  step?: StepName;
  foot?: ReactNode;
  busy?: boolean;
};

/** One question at a time. The scene is blank until the person answers; then
 * the light goes on over what they said. */
export function PortraitFrame({ children, index = -1, number, total = 8, atMost, view, label, title, figure = 'answering', history = false, extra,
  completed, blanks, onPick, onBack, info, step: about, foot, busy }: FrameProps) {
  const panel = useRef<HTMLDivElement>(null);
  const instructions = useRef<HTMLDialogElement>(null);
  const id = useId();
  const ready = useRef(false);
  const topic = portraitTopics[index];
  const step = number ?? index + 1;
  const name = label ?? topic?.title ?? 'Entrevista';
  useEffect(() => {
    if (!ready.current) { ready.current = true; return; }
    const heading = panel.current?.querySelector('h2');
    if (heading) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
    if (window.scrollY) window.scrollTo({ top: 0, behavior: 'instant' });
  }, [index, name]);
  const scene = label || !topic ? { figure, history, title: title ?? label } : {
    figure: view?.figure ?? topic.figure, history: !!view?.said,
    title: <>{topic.title}{view?.said && <b key={view.said}>{view.said}</b>}</>,
  };
  return <Room {...scene} extra={extra} bar={<>
    {onBack && <button type="button" aria-label={label ? 'Volver' : 'Revisar la respuesta anterior'} onClick={onBack} disabled={busy}><ArrowLeft size={20} aria-hidden="true" /></button>}
    {total === 8 && (index >= 0 || completed !== undefined) && <div className={styles.strip} role="group" aria-label="Temas del recorrido">
      {portraitTopics.map((item, i) => {
        const past = i < (completed ?? index);
        const state = index === i ? 'now' : past ? blanks?.includes(i) ? 'blank' : 'said' : undefined;
        return onPick && past && state !== 'now'
          ? <button type="button" key={item.title} data-state={state} onClick={() => onPick(i)} title={item.title} aria-label={`Revisar ${item.title}`}><TopicIcon index={i} /></button>
          : <span key={item.title} data-state={state} aria-hidden="true"><TopicIcon index={i} /></span>;
      })}
    </div>}
    {!label && <p aria-live="polite"><span className="sr-only">Pregunta </span><b>{step}</b> de {atMost && 'hasta '}{total}</p>}
    {!label && <span className="sr-only" role="progressbar" aria-label="Preguntas completadas" aria-valuemin={0} aria-valuemax={total} aria-valuenow={step - 1} />}
  </>} foot={<>
    {foot}
    {about ? <StepDetails step={about}><details><summary>Más detalles</summary>{info}</details></StepDetails>
      : <button type="button" onClick={() => instructions.current?.showModal()} aria-haspopup="dialog"><Info size={18} aria-hidden="true" /> Cómo funciona</button>}
  </>}>
    <h1 className="sr-only">Umbra · {name}</h1>
    <div ref={panel} key={name}>{children}</div>
    <dialog className="window" aria-labelledby={id} ref={instructions}>
      <header><h2 id={id}>Cómo funciona</h2>
        <button type="button" onClick={() => instructions.current?.close()} aria-label="Cerrar"><X size={20} /></button></header>
      <div className={styles.info}>{info}</div>
    </dialog>
  </Room>;
}
