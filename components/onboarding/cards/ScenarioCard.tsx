'use client';

import { useState } from 'react';
import type { OpenTextAnswer, ScenarioAnswer, ScenarioQuestion } from '@/types';
import styles from '@/components/portrait/Portrait.module.css';
import { useRevision } from '../RevisionContext';
import { ChoiceActions } from './ChoiceActions';
import { OptionPicks } from './OptionPicks';

export function ScenarioCard({ question, onSubmit, submitting }: {
  question: ScenarioQuestion;
  onSubmit: (answer: ScenarioAnswer | OpenTextAnswer) => void;
  submitting: boolean;
}) {
  const revision = useRevision(question.id);
  const [selected, setSelected] = useState<string | null>(revision?.type === 'scenario' ? revision.selectedId : null);

  function submit(context?: string) {
    if (!selected || submitting) return;
    onSubmit({ questionId: question.id, ...(context ? { context } : {}), type: 'scenario', answeredAt: new Date().toISOString(), selectedId: selected });
  }

  return <div className={styles.card}>
    <p className={styles.hint}>{question.prompt}</p>
    <h2 className="voice">{question.scene}</h2>
    <p className={styles.guide}>Imaginá qué harías. La IA lo lee como una posibilidad, no como algo que ya pasó.</p>
    <div className={styles.field}><OptionPicks options={question.options} value={selected ? [selected] : []} onPick={setSelected} disabled={submitting} /></div>
    <ChoiceActions questionId={question.id} ready={!!selected} submitting={submitting} onChoice={submit} onWrite={onSubmit} />
  </div>;
}
