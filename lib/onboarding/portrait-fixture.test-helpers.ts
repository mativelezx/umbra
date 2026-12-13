import { portraitStep } from './portrait';
import type { OnboardingAnswer, OnboardingTurn } from '@/types';

export const at = '2026-12-13T10:00:00.000Z';
export const firstWriting = 'Con mis amigos invento cuentos sobre los viajes que hacemos en tren.';
export const lastWriting = 'Hace un año armaba un plan detallado. Ahora pruebo antes de comprometerme.';

export function portraitSample(seeded = false): OnboardingTurn[] {
  const turns: OnboardingTurn[] = [];
  for (let i = 0; i < (seeded ? 3 : 8); i++) {
    const question = portraitStep(i, turns.at(-1)?.answer, seeded);
    const base = { questionId: question.id, answeredAt: at };
    let answer: OnboardingAnswer;
    switch (question.type) {
      case 'open_text': answer = { ...base, type: question.type, text: i === (seeded ? 0 : 2) ? firstWriting : lastWriting }; break;
      case 'multi_choice': answer = { ...base, type: question.type, selectedIds: [i === 0 ? 'make' : i === 4 ? 'learn' : 'listen'] }; break;
      case 'polarity': answer = { ...base, type: question.type, value: 25 }; break;
      case 'metaphor': answer = { ...base, type: question.type, selectedId: 'fork' }; break;
      case 'ranking': answer = { ...base, type: question.type, orderedIds: ['freedom','curiosity','others','future'] }; break;
      default: throw new Error('Unexpected question');
    }
    turns.push({ question, answer, signals: [], insights: [] });
  }
  return turns;
}
