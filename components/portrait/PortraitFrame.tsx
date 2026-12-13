'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowCounterClockwise, Info, X } from '@phosphor-icons/react';
import { BrandWordmark } from '@/components/layout/BrandWordmark';
import { BrandMark } from '@/components/layout/BrandMark';
import { portraitTopics } from '@/lib/onboarding/portrait';
import { Plate, Figure } from './Plate';
import styles from './Portrait.module.css';

const page = (value: number) => String(value).padStart(2, '0');

type FrameProps = {
  children: ReactNode;
  index: number;
  number?: number;
  total?: number;
  label?: string;
  caption?: string;
  illustration?: number;
  paired?: number;
  referenceIndexes?: number[];
  completed?: number;
  selection?: number;
  onPick?: (step: number) => void;
  onBack?: () => void;
  onReset?: () => void;
  info: ReactNode;
  extra?: ReactNode;
  home?: ReactNode;
  status?: ReactNode;
  support?: ReactNode;
  busy?: boolean;
};

export function PortraitFrame({ children, index, number, total = 8, label, caption, illustration,
  onPick, paired, referenceIndexes, completed, onBack, onReset, info, extra, home, support, status, busy, selection = 0 }: FrameProps) {
  const [paused, setPaused] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const instructions = useRef<HTMLDialogElement>(null);
  const reset = useRef<HTMLDialogElement>(null);
  const id = useId();
  const ready = useRef(false);
  const step = number ?? index + 1;
  const topic = portraitTopics[index];
  const title = label ?? topic?.title;
  const cover = illustration ?? topic?.plate ?? 0;
  const isQuestion = !label;
  const canNavigate = !!onPick && total === 8;
  useEffect(() => {
    if (!ready.current) { ready.current = true; return; }
    const heading = panel.current?.querySelector('h1,h2');
    if (heading instanceof HTMLElement) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
    if (window.scrollY) window.scrollTo({ top: 0, behavior: 'instant' });
  }, [index, title]);
  return <main className={styles.stage} data-paused={paused} data-screen={isQuestion ? 'question' : 'other'}>
    <h1 className={styles.sr}>Umbra · {title}</h1>
    <header className={styles.top}>
      <div className={styles.brand}><BrandMark /><BrandWordmark /><span className={styles.sr}>Umbra</span></div>
      <div className={styles.status}>{status}</div>
      <div className={styles.tools}>
        {onReset && <button type="button" title="Volver a empezar" aria-label="Reiniciar recorrido" onClick={() => reset.current?.showModal()}>
          <ArrowCounterClockwise size={18} />
        </button>}
        <button type="button" aria-label="Cómo funciona" onClick={() => instructions.current?.showModal()} aria-haspopup="dialog">
          <Info size={20} /><span>Cómo funciona</span>
        </button>
        {home}
      </div>
    </header>

    <div className={styles.spread}>
      <div className={styles.art}>
        <Figure number={cover} paired={paired} shift={selection} paused={paused} />
        <div className={styles.index}>
          {total === 8 && <div className={styles.strip} role="group" aria-label="Temas del recorrido">
            {portraitTopics.map((item, i) => {
              const canPick = canNavigate && i < (completed ?? 0) && i !== index;
              const attrs = { className: styles.thumb, 'data-linked': referenceIndexes?.includes(i), 'data-past': i < (completed ?? index), 'data-active': index === i };
              return canPick ? <button type="button" key={item.title} {...attrs}
                onClick={() => onPick(i)} title={item.title} aria-label={`Revisar ${item.title}`}>
                <Plate number={item.plate} />
              </button> : <span key={item.title} {...attrs} aria-hidden="true"><Plate number={item.plate} /></span>;
            })}
          </div>}
          {caption && <p>{caption}</p>}
        </div>
      </div>

      <div className={styles.body} ref={panel}>
        <div className={styles.bar}>
          {onBack && <button type="button" aria-label={isQuestion ? 'Revisar la respuesta anterior' : 'Volver'} onClick={onBack} disabled={busy}><ArrowLeft size={20} /></button>}
          <div className={styles.topic}>{title}</div>
          {isQuestion && <>
            <span className={styles.track} role="progressbar" aria-label="Preguntas completadas" aria-valuemin={0} aria-valuemax={total}
              aria-valuenow={step - 1}>
              {Array.from({ length: total }, (_, i) => <i data-through={i < step} key={i} />)}
            </span>
            <span className={styles.counter} aria-live="polite"><span className={styles.sr}>Pregunta </span>{page(step)}<span> / {page(total)}</span></span>
          </>}
        </div>
        <div className={styles.leaf} key={index}>{children}</div>
      </div>
    </div>

    <footer className={styles.foot}>
      {extra}{support}
    </footer>

    <dialog className={styles.modal} aria-labelledby={id} ref={instructions}>
      <div className={styles.dialogHeader}>
        <h2 id={id}>Cómo funciona</h2>
        <button onClick={() => instructions.current?.close()} type="button" aria-label="Cerrar"><X size={19} /></button>
      </div>
      {info}
      <button className={styles.pause} type="button" onClick={() => setPaused(!paused)}>
        {paused ? 'Reanudar movimiento' : 'Pausar movimiento'}
      </button>
    </dialog>
    {onReset && <dialog className={styles.modal} aria-labelledby={id + '-restart'} ref={reset}>
      <div className={styles.dialogHeader}><h2 id={id + '-restart'}>¿Empezar de nuevo?</h2></div>
      <p>Se borrarán las respuestas que tenés abiertas en este recorrido.</p>
      <div className={styles.dialogOptions}>
        <button type="button" onClick={() => reset.current?.close()}>Volver</button>
        <button type="button" className={styles.primary} onClick={() => { reset.current?.close(); onReset(); }}>Borrar y empezar</button>
      </div>
    </dialog>}
  </main>;
}
