'use client';

import { useState } from 'react';
import { Slide } from '@/components/portrait/Slide';
import { marginLabel } from '@/lib/onboarding/contrast';
import type { OpenTextAnswer, PolarityAnswer, PolarityQuestion } from '@/types';
import styles from '@/components/portrait/Portrait.module.css';
import { useRevision } from '../RevisionContext';
import { ChoiceActions } from './ChoiceActions';

/** What each of the five positions says, in the words of the question. */
export function positionNames({ id, leftPole, rightPole }: PolarityQuestion) {
  return [`Mucho más cerca de «${leftPole.label}»`, `Un poco más cerca de «${leftPole.label}»`, 'En el medio, sin inclinarme por un lado',
    `Un poco más cerca de «${rightPole.label}»`, `Mucho más cerca de «${rightPole.label}»`].map((name, i) => marginLabel(id, i * 25) ?? name);
}

export function PolarityCard({ question, onSubmit, submitting }: {
  question: PolarityQuestion;
  onSubmit: (answer: PolarityAnswer | OpenTextAnswer) => void;
  submitting: boolean;
}) {
  const revision = useRevision(question.id);
  const [value, setValue] = useState<number | null>(revision?.type === 'polarity' ? revision.value : null);

  function submit(context?: string) {
    if (value === null || submitting) return;
    onSubmit({ questionId: question.id, type: 'polarity', answeredAt: new Date().toISOString(), value, ...(context ? { context } : {}) });
  }

  return <div className={styles.card}>
    <h2 className="voice">{question.prompt}</h2>
    <p className={styles.guide}>Mové el punto hacia lo que más se acerque a tu experiencia. Hay cinco posiciones.</p>
    <div className={styles.field}>
      <Slide names={positionNames(question)} value={value} onChange={setValue} blank="Elegí un punto" label={question.prompt} disabled={submitting}
        marks={[question.leftPole.label, 'Punto medio', question.rightPole.label]} />
    </div>
    <ChoiceActions questionId={question.id} ready={value !== null} submitting={submitting} onChoice={submit} onWrite={onSubmit} />
  </div>;
}
