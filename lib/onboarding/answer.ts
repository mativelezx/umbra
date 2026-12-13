import type { OnboardingAnswer, OnboardingQuestion } from '@/types';
import { energy, portraitSelection, isPortraitQuestion } from './portrait';

export const CHOICE_CONTEXT_MAX = 600;

/** Shared anchors. Old sessions used a continuous slider and a neutral band. */
export function polarityPosition(value: number) {
  if (value < 40) return 'left';
  if (value > 60) return 'right';
  return 'middle';
}

/** A free response may replace any closed choice. Never silently attach a
 * previous card's answer, duplicates, unknown IDs or a partial ranking. */
export function matchesQuestion(q: OnboardingQuestion, a: OnboardingAnswer) {
  if (q.id !== a.questionId) return false;
  if (a.type === 'open_text') {
    if (isPortraitQuestion(q)) {
      const words = a.text.trim().split(/\s+/).filter(Boolean).length;
      return q.type === 'open_text' ? words >= q.minWords && words <= q.maxWords : words >= 1 && words <= 200;
    }
    return a.text.trim().length > 0;
  }
  switch (a.type) {
    case 'polarity':
      return q.type === 'polarity' && a.value >= 0 && a.value <= 100 && (q.id !== energy.id || a.value % 25 === 0);
    case 'scenario':
      return q.type === 'scenario' && q.options.some(o => o.id === a.selectedId);
    case 'metaphor':
      return q.type === 'metaphor' && q.cards.some(o => o.id === a.selectedId);
    case 'ranking':
      return q.type === 'ranking' && a.orderedIds.length === q.items.length
        && new Set(a.orderedIds).size === a.orderedIds.length && a.orderedIds.every(id => q.items.some(i => i.id === id));
    case 'multi_choice':
      return q.type === 'multi_choice' && a.selectedIds.length > 0 && (q.allowMultiple || a.selectedIds.length === 1)
        && portraitSelection(q, a.selectedIds)
        && new Set(a.selectedIds).size === a.selectedIds.length && a.selectedIds.every(id => q.options.some(o => o.id === id));
  }
}
