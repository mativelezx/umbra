'use client';

import { ProgressCount } from '@/components/motion/ProgressCount';
import { ExplainedText } from '@/components/ui/ExplainedText';
import { Tick } from '@/components/ui/Tick';
import type { MicroGoal } from '@/types';
import styles from './ActivitySteps.module.css';

/** Paper until the person does them, then black. Both places that show an
 * activity share this list, so a step always looks and works the same. */
export function ActivitySteps({ goals, saving, onToggle, note }: {
  goals: MicroGoal[]; saving?: boolean; onToggle: (goalId: string) => void; note: string;
}) {
  const done = goals.filter(goal => goal.completed).length;
  if (!goals.length) return null;
  return <div className={styles.steps}>
    <h3>{done === goals.length && !saving ? 'Lo hiciste' : 'Paso a paso'} <span aria-live="polite"><ProgressCount value={done} after={` de ${goals.length}`} /></span></h3>
    <ul>{goals.map(goal => <li key={goal.id}>
      <Tick checked={goal.completed} disabled={saving} onChange={() => onToggle(goal.id)}><ExplainedText text={goal.text} document /></Tick>
    </li>)}</ul>
    <p role="status">{saving ? 'Guardando el cambio…' : note}</p>
  </div>;
}
