'use client';

import { useState } from 'react';
import type { MetaphorAnswer, MetaphorQuestion, OpenTextAnswer } from '@/types';
import styles from '@/components/portrait/Portrait.module.css';
import { useRevision } from '../RevisionContext';
import { ChoiceActions } from './ChoiceActions';
import { PhosphorIcon } from './PhosphorIcon';

export function MetaphorCard({ question, onSubmit, submitting }: {
  question: MetaphorQuestion;
  onSubmit: (answer: MetaphorAnswer | OpenTextAnswer) => void;
  submitting: boolean;
}) {
  const revision = useRevision(question.id);
  const [selected, setSelected] = useState<string | null>(revision?.type === 'metaphor' ? revision.selectedId : null);

  function submit(context?: string) {
    if (!selected || submitting) return;
    onSubmit({ questionId: question.id, ...(context ? { context } : {}), type: 'metaphor', answeredAt: new Date().toISOString(), selectedId: selected });
  }

  return <div className={styles.card}>
    <h2 className="voice">{question.prompt}</h2>
    <p className={styles.guide}>{question.instruction} Es una imagen para pensar. Podés explicar qué significa para vos.</p>
    <div className={styles.field}>
      <div className={`picks ${styles.pairs} ${styles.pictures}`}>{question.cards.map(card => <button key={card.id} type="button" className="pick"
        disabled={submitting} aria-pressed={selected === card.id} onClick={() => setSelected(card.id)}>
        <PhosphorIcon name={card.iconHint} size={30} /><span><strong>{card.title}</strong>{card.description}</span>
      </button>)}</div>
    </div>
    <ChoiceActions questionId={question.id} ready={!!selected} submitting={submitting} onChoice={submit} onWrite={onSubmit} />
  </div>;
}
