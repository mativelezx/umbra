'use client';

import { useState } from 'react';
import { comparison } from '@/lib/onboarding/contrast';
import type { MultiChoiceAnswer, MultiChoiceQuestion, OpenTextAnswer } from '@/types';
import styles from '@/components/portrait/Portrait.module.css';
import { useRevision } from '../RevisionContext';
import { ChoiceActions } from './ChoiceActions';
import { ComparisonPicker } from './ComparisonPicker';
import { OptionPicks } from './OptionPicks';

export function MultiChoiceCard({ question, onSubmit, submitting }: {
  question: MultiChoiceQuestion;
  onSubmit: (answer: MultiChoiceAnswer | OpenTextAnswer) => void;
  submitting: boolean;
}) {
  const revision = useRevision(question.id);
  const [selected, setSelected] = useState<string[]>(revision?.type === 'multi_choice' ? revision.selectedIds : []);
  const pair = question.id === comparison.id;

  function toggle(id: string) {
    setSelected(current => !question.allowMultiple ? [id]
      : current.includes(id) ? current.filter(value => value !== id) : [...current, id]);
  }
  function submit(context?: string) {
    if (!selected.length || submitting) return;
    onSubmit({ questionId: question.id, ...(context ? { context } : {}), type: 'multi_choice', answeredAt: new Date().toISOString(), selectedIds: selected });
  }

  return <div className={styles.card}>
    <h2 className="voice">{question.prompt}</h2>
    {!pair && <p className={styles.guide}>{question.allowMultiple ? 'Podés elegir más de una opción.' : 'Elegí lo que más se acerca a tu experiencia.'} Si ninguna encaja, podés escribir.</p>}
    <div className={styles.field}>
      {pair ? <ComparisonPicker value={selected[0] ?? null} disabled={submitting} onChange={id => setSelected(id ? [id] : [])} />
        : <OptionPicks options={question.options} value={selected} onPick={toggle} disabled={submitting} />}
    </div>
    <ChoiceActions questionId={question.id} ready={selected.length > 0} submitting={submitting} onChoice={submit} onWrite={onSubmit} />
  </div>;
}
