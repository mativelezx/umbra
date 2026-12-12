'use client';

import { useRevision } from '../RevisionContext';

import { useId, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Compass, PencilSimple } from '@phosphor-icons/react';
import { Button } from '@/components/ui/Button';
import { wordCount } from '@/lib/utils';
import type { OpenTextAnswer, OpenTextQuestion } from '@/types';

const steps = [
  ['Situación', '¿Qué pasó y en qué momento?', 'Elegí una ocasión que recuerdes. Podés omitir nombres y lugares.'],
  ['Tu respuesta', '¿Qué hiciste o decidiste en ese momento?', 'Si algo influyó en lo que hiciste, podés contarlo.'],
  ['Matiz', '¿Cuándo podría ser diferente?', 'Si fue algo excepcional, habitual o no lo tenés claro, podés decirlo.'],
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
  const valid = count >= min && count <= question.maxWords && value.length <= limit;
  const index = step ?? 0;
  const remaining = limit - parts.reduce((size, part, i) => size + (i !== index && part.trim() ? part.trim().length + 2 : 0), 0);
  const help = count === 0 ? `Entre ${min} y ${question.maxWords} palabras`
    : count < min ? `${count} de ${min} palabras como mínimo`
    : count > question.maxWords ? `Acortá el texto a ${question.maxWords} palabras. Escribiste ${count}.`
    : `${count} palabras · máximo ${question.maxWords}`;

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

  return <div className="writing-answer">
    <header>
      <h2>{question.prompt}</h2>
      <p>Contá una situación concreta con tus palabras. Podés dejar afuera cualquier dato que te identifique.</p>
    </header>
    <div className="answer-mode">
      <label htmlFor={id}>{step === null ? 'Tu respuesta' : `Paso ${index + 1} de 3 · ${steps[index][0]}`}</label>
      <button type="button" disabled={submitting} aria-expanded={step !== null}
        onClick={() => changeStep(step === null ? 0 : null)}>
        {step === null ? <><Compass size={18} /> Guiame paso a paso</> : <><PencilSimple size={18} /> Ver todo el texto</>}
      </button>
    </div>
    {step !== null && <div className="writing-prompt" key={step} aria-live="polite">
      <div aria-hidden="true">{steps.map(([name], i) => <i key={name} data-active={i === step} />)}</div>
      <h3 id={id + '-prompt'}>{steps[step][1]}</h3>
      <p>{steps[step][2]}</p>
    </div>}
    <textarea ref={field} id={id} rows={4} value={parts[index]} readOnly={submitting}
      aria-label={step === null ? question.prompt : steps[index][1]}
      aria-describedby={id + '-hint ' + id + '-words'}
      aria-invalid={count > question.maxWords}
      onChange={event => setParts(parts.map((part, i) => i === index ? event.target.value : part))}
      placeholder={step === null ? 'Escribí acá…' : 'Este paso es opcional…'}
      maxLength={Math.max(0, remaining)} />
    <div className="answer-size">
      <span id={id + '-words'} data-excess={count > question.maxWords || undefined}>{help}</span>
      {remaining <= parts[index].length && <span role="status">Alcanzaste el límite de caracteres.</span>}
    </div>
    <div className="writing-actions">
      {step === null ? <>
        <p id={id + '-hint'}>Antes de seguir, revisá si se entiende lo que hiciste y qué influyó. La extensión no es una nota.</p>
        <Button type="button" size="lg" onClick={submit} disabled={!valid} loading={submitting}>Continuar <ArrowRight size={18} /></Button>
      </> : <>
        <button type="button" className="answer-previous" onClick={() => changeStep(index === 0 ? null : index - 1)}>
          <ArrowLeft size={18} /> {index === 0 ? 'Volver' : 'Anterior'}
        </button>
        <Button type="button" size="lg" onClick={() => changeStep(index === steps.length - 1 ? null : index + 1)}>
          {index === steps.length - 1 ? 'Revisar mi respuesta' : 'Siguiente paso'} <ArrowRight size={18} />
        </Button>
      </>}
    </div>
    {step !== null && <p className="guide-privacy" id={id + '-hint'}>Los tres pasos forman una sola respuesta. Podés omitir alguno. Nada se envía hasta que revises y toques «Continuar».</p>}
  </div>;
}
