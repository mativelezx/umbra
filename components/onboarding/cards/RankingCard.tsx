'use client';

import { useState } from 'react';
import { RankingPicks } from '@/components/portrait/RankingPicks';
import type { OpenTextAnswer, RankingAnswer, RankingQuestion } from '@/types';
import styles from '@/components/portrait/Portrait.module.css';
import { useRevision } from '../RevisionContext';
import { ChoiceActions } from './ChoiceActions';

export function RankingCard({ question, onSubmit, submitting }: {
  question: RankingQuestion;
  onSubmit: (answer: RankingAnswer | OpenTextAnswer) => void;
  submitting: boolean;
}) {
  const revision = useRevision(question.id);
  const [ordered, setOrdered] = useState<string[]>(revision?.type === 'ranking' ? revision.orderedIds : []);
  const complete = ordered.length === question.items.length;

  function submit(context?: string) {
    if (!complete || submitting) return;
    onSubmit({ questionId: question.id, ...(context ? { context } : {}), type: 'ranking', answeredAt: new Date().toISOString(), orderedIds: ordered });
  }

  return <div className={styles.card}>
    <h2 className="voice">{question.prompt}</h2>
    <p className={styles.guide}>{question.instruction}</p>
    <div className={styles.field}><RankingPicks items={question.items} value={ordered} onChange={setOrdered} disabled={submitting} /></div>
    <ChoiceActions questionId={question.id} ready={complete} submitting={submitting} onChoice={submit} onWrite={onSubmit} />
  </div>;
}
