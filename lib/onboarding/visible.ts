import type { OnboardingQuestion, OnboardingTurn } from '@/types';

/** The participant sees the same choices that will be used for the final
 * transcript. Internal probes and provisional interpretations stay private. */
function visibleQuestion(q: OnboardingQuestion): OnboardingQuestion {
  const base = { id: q.id, turnIndex: q.turnIndex, prompt: q.prompt };
  switch (q.type) {
    case 'open_text':
      return { ...base, type: q.type, minWords: q.minWords, maxWords: q.maxWords, placeholder: '' };
    case 'multi_choice':
      return { ...base, type: q.type, allowMultiple: q.allowMultiple,
        options: q.options.map(({ id, label, iconHint }) => ({ id, label, iconHint })) };
    case 'scenario':
      return { ...base, type: q.type, scene: q.scene,
        options: q.options.map(({ id, label, iconHint }) => ({ id, label, iconHint })) };
    case 'polarity':
      return { ...base, type: q.type, leftPole: { label: q.leftPole.label }, rightPole: { label: q.rightPole.label } };
    case 'ranking':
      return { ...base, type: q.type, instruction: q.instruction, items: q.items.map(({ id, label }) => ({ id, label })) };
    case 'metaphor':
      return { ...base, type: q.type, instruction: q.instruction,
        cards: q.cards.map(({ id, title, description, iconHint }) => ({ id, title, description, iconHint })) };
  }
}

export function visibleTurn(turn: OnboardingTurn): OnboardingTurn {
  return { question: visibleQuestion(turn.question), answer: null, signals: [], insights: [] };
}
