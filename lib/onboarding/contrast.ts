import type { MultiChoiceQuestion, OnboardingQuestion, OnboardingTurn } from '@/types';
import { matchesQuestion } from './answer';

export function marginLabel(id: string, value: number): string | undefined {
  if (id === 'umbra-margin-contrast-v1') {
    return ['Mucho menos margen', 'Algo menos de margen', 'Un margen parecido', 'Algo más de margen', 'Mucho más margen'][value / 25];
  }
  if (id === 'umbra-margin-v1') {
    return ['Casi ningún margen', 'Poco margen', 'En el medio', 'Bastante margen', 'Mucho margen'][value / 25];
  }
}

export const comparison: MultiChoiceQuestion = {
  id: 'umbra-comparison-v1', turnIndex: 1, type: 'multi_choice', allowMultiple: false,
  prompt: 'Pensá en otra vez que buscabas algo parecido. ¿Qué pasó esa vez?',
  options: [
    { id: 'result', label: 'Hice algo parecido y el resultado cambió', iconHint: 'Target' },
    { id: 'action', label: 'Actué distinto y el resultado fue parecido', iconHint: 'Path' },
    { id: 'both', label: 'Cambiaron mi forma de actuar y el resultado', iconHint: 'Compass' },
    { id: 'neither', label: 'Actué de forma parecida y el resultado también se pareció', iconHint: 'Waves' },
    { id: 'single', label: 'No tengo otra ocasión para comparar', iconHint: 'Question' },
  ],
};

export const difference: MultiChoiceQuestion = {
  id: 'umbra-difference-v1', turnIndex: 3, type: 'multi_choice', allowMultiple: false,
  prompt: 'Entre las dos ocasiones, ¿qué diferencia te interesa entender mejor?',
  options: [
    { id: 'time', label: 'El tiempo que tenía', iconHint: 'Clock' },
    { id: 'company', label: 'Quiénes estaban conmigo', iconHint: 'UsersThree' },
    { id: 'info', label: 'Lo que sabía al empezar', iconHint: 'Eye' },
    { id: 'roles', label: 'Cómo se repartían las tareas', iconHint: 'Path' },
    { id: 'other', label: 'Otra diferencia', iconHint: 'Compass' },
    { id: 'unsure', label: 'No distingo una diferencia clara', iconHint: 'Question' },
  ],
};

export const observe: MultiChoiceQuestion = {
  id: 'umbra-observe-v1', turnIndex: 3, type: 'multi_choice', allowMultiple: false,
  prompt: 'Si se repitiera la situación, ¿qué te gustaría observar?',
  options: [
    { id: 'before', label: 'Qué espero que pase', iconHint: 'Target' },
    { id: 'decision', label: 'Cuándo tomo la primera decisión', iconHint: 'Clock' },
    { id: 'other', label: 'Cómo intervienen otras personas', iconHint: 'UsersThree' },
    { id: 'after', label: 'Qué pasa después de actuar', iconHint: 'Path' },
    { id: 'unsure', label: 'Todavía no sé', iconHint: 'Question' },
  ],
};

function selected(turn: OnboardingTurn | undefined, expected: MultiChoiceQuestion) {
  if (turn?.question.id !== expected.id || turn.question.prompt !== expected.prompt ||
      turn.answer?.type !== 'multi_choice' || !matchesQuestion(expected, turn.answer)) return null;
  return turn.answer.selectedIds[0] ?? null;
}

export function contrastAnswers(turns: OnboardingTurn[]) {
  const relation = selected(turns[1], comparison);
  const focus = selected(turns[3], relation === 'single' ? observe : difference);
  return { relation, focus };
}

/** These are an interview, not psychometric items. All can be replaced
 * by free writing. Legacy sessions only continue a branch they started. */
export function nextContrastQuestion(turns: OnboardingTurn[], seeded: boolean): OnboardingQuestion | null {
  if (turns[0]?.answer?.type !== 'open_text' || turns.some(turn => !turn.answer)) return null;
  if (turns.length === 1 && turns[0].question.id !== comparison.id) return comparison;
  const { relation } = contrastAnswers(turns);
  if (!relation) return null;
  if (turns.length === 2) {
    const single = relation === 'single';
    return {
      id: single ? 'umbra-margin-v1' : 'umbra-margin-contrast-v1', turnIndex: 2, type: 'polarity',
      prompt: single ? 'En la situación que contaste, ¿cuánto margen tenías para elegir qué hacer?'
        : 'Esa otra vez, ¿cuánto margen tenías para decidir en comparación con la primera?',
      leftPole: { label: single ? 'Casi ninguno' : 'Menos margen' },
      rightPole: { label: single ? 'Mucho' : 'Más margen' },
    };
  }
  if (turns.length !== 3 || seeded || !['umbra-margin-v1', 'umbra-margin-contrast-v1'].includes(turns[2].question.id)) return null;
  return relation === 'single' ? observe : difference;
}
