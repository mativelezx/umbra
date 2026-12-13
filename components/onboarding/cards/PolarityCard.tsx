'use client';

import { useRevision } from '../RevisionContext';

import { useId, useState } from 'react';
import { ArrowLeft, ArrowRight } from '@phosphor-icons/react';
import type { OpenTextAnswer, PolarityAnswer, PolarityQuestion } from '@/types';
import { ChoiceActions } from './ChoiceActions';
import { marginLabel } from '@/lib/onboarding/contrast';

export function PolarityCard({ question, onSubmit, submitting }: {
  question: PolarityQuestion;
  onSubmit: (answer: PolarityAnswer | OpenTextAnswer) => void;
  submitting: boolean;
}) {
  const revision = useRevision(question.id);
  const [choice, setChoice] = useState<number | null>(revision?.type === 'polarity' ? revision.value : null);
  const help = useId();
  const value = choice ?? 50;
  const side = value < 50 ? question.leftPole.label : question.rightPole.label;
  const description = choice === null ? 'Sin respuesta' : marginLabel(question.id, choice) ??
    (value === 50 ? 'En el medio, sin inclinarme por un lado' : `${value === 0 || value === 100 ? 'Mucho' : 'Un poco'} más cerca de «${side}»`);

  return <div className="polarity-question">
    <header>
      <h2>{question.prompt}</h2>
      <p id={help}>Mové el control hacia la opción que más se acerque a tu experiencia. Hay cinco posiciones. También podés elegir el centro.</p>
    </header>
    <div className="pole-labels">
      <button type="button" onClick={() => setChoice(0)} disabled={submitting}>{question.leftPole.label}</button>
      <button type="button" onClick={() => setChoice(100)} disabled={submitting}>{question.rightPole.label}</button>
    </div>
    <div className="pole-control">
      <button type="button" aria-label="Acercarme a la izquierda" onClick={() => setChoice(value - 25)} disabled={submitting || value === 0}><ArrowLeft size={17} /></button>
      <div className="pole-track" data-chosen={choice !== null}>
        <div aria-hidden="true">{[0,25,50,75,100].map(tick => <i key={tick} />)}</div>
        <input type="range" min={0} max={100} step={25} value={value}
          onChange={event => setChoice(event.target.valueAsNumber)}
          onClick={event => setChoice(event.currentTarget.valueAsNumber)}
          disabled={submitting} aria-label={question.prompt} aria-describedby={help}
          aria-valuetext={description} />
      </div>
      <button type="button" aria-label="Acercarme a la derecha" onClick={() => setChoice(value + 25)} disabled={submitting || value === 100}><ArrowRight size={17} /></button>
    </div>
    <div className="pole-decision">
      <p role="status">{description}</p>
      <button type="button" disabled={submitting} onClick={() => setChoice(50)}>Elegir el punto medio</button>
    </div>
    <ChoiceActions questionId={question.id} ready={choice !== null} submitting={submitting} onWrite={onSubmit}
      onChoice={context => {
        if (choice === null || submitting) return;
        onSubmit({ questionId: question.id, type: 'polarity', answeredAt: new Date().toISOString(),
          value: choice, ...(context ? { context } : {}) });
      }} />
  </div>;
}
