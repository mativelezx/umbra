import type { FormEvent, RefObject } from 'react';
import { ArrowLeft, ArrowRight, X } from '@phosphor-icons/react';
import { BrandMark } from '@/components/layout/BrandMark';
import { Moon } from '@/components/ui/Moon';
import { BFI2S_CHOICES, BFI2S_ITEMS } from '@/lib/assessment/bfi2s';
import styles from './SelfReport.module.css';

export const blocks = [0, 1, 2, 3, 4];

/** Six phrases at a time. A row is paper until somebody answers it; the black
 * spreads from the option they chose. */
export function QuestionnaireItems({ heading, page, answers, localOnly, onAnswer, onPage, onLeave }: {
  heading: RefObject<HTMLHeadingElement>; page: number; answers: readonly (number | null)[]; localOnly: boolean;
  onAnswer: (position: number, value: number) => void; onPage: (page: number) => void; onLeave: () => void;
}) {
  const first = page * 6;
  const count = answers.filter(answer => answer !== null).length;
  const complete = answers.slice(first, first + 6).every(answer => answer !== null);
  function next(event: FormEvent) {
    event.preventDefault();
    if (complete) onPage(page + 1);
  }
  return <main className={styles.items} data-assessment="items">
    <header className={styles.top}>
      <BrandMark />
      <div className={styles.strip} role="group" aria-label="Bloques del cuestionario">{blocks.map(block => {
        const part = answers.slice(block * 6, block * 6 + 6).filter(answer => answer !== null).length / 6;
        return block < page ? <button type="button" key={block} aria-label={`Volver al bloque ${block + 1}`} onClick={() => onPage(block)}><Moon part={part} size={30} /></button>
          : <span key={block} data-now={block === page || undefined} aria-hidden="true"><Moon part={part} size={30} /></span>;
      })}</div>
      <p aria-live="polite"><b>{count}</b> de 30<span className="sr-only"> respondidas. Bloque {page + 1} de 5.</span></p>
      <progress className="sr-only" value={count} max={30} aria-label="Afirmaciones respondidas" />
      <button type="button" className={styles.leave} onClick={onLeave}><span>{localOnly ? 'Borrar y salir' : 'Salir sin guardar'}</span><X size={20} aria-hidden="true" /></button>
    </header>
    <form autoComplete="off" key={page} onSubmit={next}>
      <div className={styles.legend}>
        <div><h1 ref={heading} tabIndex={-1} className="voice">¿Cuánto estás <b>de acuerdo?</b></h1><p>Me describo como alguien…</p></div>
        <ol aria-hidden="true">{BFI2S_CHOICES.map((choice, i) => <li key={choice}><Moon part={i / 4} size={22} />{choice}</li>)}</ol>
      </div>
      {BFI2S_ITEMS.slice(first, first + 6).map((item, i) => {
        const position = first + i;
        const answer = answers[position];
        return <fieldset key={position} className={styles.row} data-said={answer ?? undefined}>
          <legend><span>{position + 1}</span>{item}</legend>
          <div className={styles.options}>{BFI2S_CHOICES.map((choice, j) => <label key={choice}>
            <input type="radio" name={`item-${position + 1}`} value={j + 1} checked={answer === j + 1} onChange={() => onAnswer(position, j + 1)} required />
            <span><b aria-hidden="true">{j + 1}</b><span className="sr-only">{choice}</span></span>
          </label>)}</div>
          <p className={styles.ends} aria-hidden="true">{answer ? <b key={answer}>{BFI2S_CHOICES[answer - 1]}</b> : <><span>{BFI2S_CHOICES[0]}</span><span>{BFI2S_CHOICES[4]}</span></>}</p>
        </fieldset>;
      })}
      <div className={styles.turn}>
        <button type="button" className="quiet-act" onClick={() => onPage(page - 1)}><ArrowLeft size={20} aria-hidden="true" /> Volver</button>
        <button type="submit" className="act" disabled={!complete}>{page < 4 ? 'Siguientes 6' : 'Revisar respuestas'} <ArrowRight size={20} aria-hidden="true" /></button>
      </div>
    </form>
  </main>;
}
