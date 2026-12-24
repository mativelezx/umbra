'use client';

import { useEffect, useRef } from 'react';
import type { OnboardingAnswer, OnboardingQuestion } from '@/types';
import styles from '@/components/portrait/Portrait.module.css';
import { RevisionContext } from './RevisionContext';
import { OpenTextCard } from './cards/OpenTextCard';
import { MultiChoiceCard } from './cards/MultiChoiceCard';
import { ScenarioCard } from './cards/ScenarioCard';
import { RankingCard } from './cards/RankingCard';
import { PolarityCard } from './cards/PolarityCard';
import { MetaphorCard } from './cards/MetaphorCard';

interface QuestionCardProps {
  question: OnboardingQuestion;
  onSubmit: (answer: OnboardingAnswer) => void;
  submitting: boolean;
  revision?: OnboardingAnswer | null;
}

/** The questions of interviews that started with an earlier protocol. */
export function QuestionCard({ question, onSubmit, submitting, revision = null }: QuestionCardProps) {
  const container = useRef<HTMLDivElement>(null);
  const previousQuestionId = useRef(question.id);

  useEffect(() => {
    if (previousQuestionId.current === question.id) return;
    previousQuestionId.current = question.id;
    const heading = container.current?.querySelector('h2');
    if (heading) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
      container.current?.scrollIntoView({ block: 'start', behavior: 'auto' });
    }
  }, [question.id]);

  return <div ref={container} className="scroll-mt-20">
    <RevisionContext.Provider value={revision} key={question.id}>
      {renderInner(question, onSubmit, submitting)}
      {revision?.questionId === question.id && <p role="status" className={styles.hint}>Estás revisando tu respuesta. Al continuar se guarda esta versión y la próxima pregunta puede cambiar.</p>}
    </RevisionContext.Provider>
  </div>;
}

function renderInner(question: OnboardingQuestion, onSubmit: (answer: OnboardingAnswer) => void, submitting: boolean) {
  const actions = { onSubmit, submitting };
  switch (question.type) {
    case 'open_text': return <OpenTextCard question={question} {...actions} />;
    case 'multi_choice': return <MultiChoiceCard question={question} {...actions} />;
    case 'scenario': return <ScenarioCard question={question} {...actions} />;
    case 'ranking': return <RankingCard question={question} {...actions} />;
    case 'polarity': return <PolarityCard question={question} {...actions} />;
    case 'metaphor': return <MetaphorCard question={question} {...actions} />;
  }
}
