'use client';

import { useId, useRef, useState } from 'react';
import { ArrowRight, Compass, PencilSimple } from '@phosphor-icons/react';
import { Button } from '@/components/ui/Button';
import { wordCount } from '@/lib/utils';
import type { OpenTextAnswer, OpenTextQuestion } from '@/types';
import styles from '@/components/portrait/Portrait.module.css';
import { useRevision } from '../RevisionContext';

const steps = [
  ['¿Qué pasó y en qué momento?', 'Elegí una ocasión que recuerdes. Podés omitir nombres y lugares.'],
  ['¿Qué hiciste o decidiste en ese momento?', 'Si algo influyó en lo que hiciste, podés contarlo.'],
  ['¿Cuándo podría ser diferente?', 'Si fue algo excepcional, habitual o no lo tenés claro, podés decirlo.'],
];
const limit = 4800;

export function OpenTextCard({ question, onSubmit, submitting }: {
  question: OpenTextQuestion;
  onSubmit: (answer: OpenTextAnswer) => void;
  submitting: boolean;
}) {
  const revision = useRevision(question.id);
  const id = useId();
  const field = useRef<HTMLTextAreaElement>(null);
  const [parts, setParts] = useState([revision?.type === 'open_text' ? revision.text : '', '', '']);
  const [step, setStep] = useState<number | null>(null);
  const value = parts.map(part => part.trim()).filter(Boolean).join('\n\n');
  const count = wordCount(value);
  const min = Math.max(1, question.minWords);
  const over = count > question.maxWords;
  const valid = count >= min && !over && value.length <= limit;
  const index = step ?? 0;
  const remaining = limit - parts.reduce((size, part, i) => size + (i !== index && part.trim() ? part.trim().length + 2 : 0), 0);

  function changeStep(next: number | null) {
    if (next === null) setParts([value, '', '']);
    setStep(next);
    requestAnimationFrame(() => field.current?.focus({ preventScroll: true }));
  }
  function submit() {
    if (!valid || submitting || step !== null) return;
    // The prompts are UI guidance. Only words entered in the field are sent.
    onSubmit({ questionId: question.id, type: 'open_text', answeredAt: new Date().toISOString(), text: value });
  }

  return <div className={styles.card}>
    <h2 className="voice">{question.prompt}</h2>
    <p className={styles.guide}>{step === null ? 'Contá una situación concreta. Podés dejar afuera cualquier dato que te identifique.'
      : 'Los tres pasos forman una respuesta y podés omitir alguno. Nada se envía hasta que la revises.'}</p>
    <div className={styles.field}>
      {step !== null && <div className={styles.prompt} key={step} aria-live="polite">
        <span>{index + 1} de 3</span><div><h3>{steps[index][0]}</h3><p className={styles.hint}>{steps[index][1]}</p></div>
      </div>}
      <div className="field">
        <textarea ref={field} rows={5} value={parts[index]} readOnly={submitting} autoComplete="off"
          aria-label={step === null ? question.prompt : steps[index][0]} aria-describedby={id} aria-invalid={over}
          onChange={event => setParts(parts.map((part, i) => i === index ? event.target.value : part))}
          placeholder={step === null ? 'Escribí acá, a tu manera…' : 'Podés dejar este paso en blanco…'} maxLength={Math.max(0, remaining)} />
      </div>
      <div className={styles.helper}>
        <button type="button" className="text-act" disabled={submitting} aria-expanded={step !== null} onClick={() => changeStep(step === null ? 0 : null)}>
          {step === null ? <><Compass size={19} aria-hidden="true" />Guiame paso a paso</> : <><PencilSimple size={19} aria-hidden="true" />Ver todo el texto</>}
        </button>
        <span id={id} data-over={over}>{count < min ? `Mínimo ${min} palabras · ${count}` : `${count} de ${question.maxWords} palabras`}</span>
      </div>
      {remaining <= parts[index].length && <p role="status" className={styles.hint}>Llegaste al límite de caracteres.</p>}
    </div>
    <div className={styles.actions}>
      {step === null ? <Button type="button" onClick={submit} disabled={!valid} loading={submitting}>Continuar <ArrowRight size={20} aria-hidden="true" /></Button> : <>
        <button type="button" className="quiet-act" onClick={() => changeStep(index === 0 ? null : index - 1)}>{index === 0 ? 'Volver' : 'Anterior'}</button>
        <Button type="button" onClick={() => changeStep(index === steps.length - 1 ? null : index + 1)}>
          {index === steps.length - 1 ? 'Revisar mi respuesta' : 'Siguiente paso'} <ArrowRight size={20} aria-hidden="true" />
        </Button>
      </>}
    </div>
  </div>;
}
