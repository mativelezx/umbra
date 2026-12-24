import type { FigureName, MultiChoiceQuestion, OnboardingQuestion, OnboardingTurn, OpenTextQuestion, OnboardingAnswer, PortraitView } from '@/types';

// Versioned question IDs keep in-progress interviews readable. Questions and
// allowed responses originate here, never in a client-supplied transcript.
const prefix = 'umbra-portrait-v1-';
export const portraitTopics = [
  { title: 'Deseos', figure: 'wishing', guide: 'Elegí una o dos cosas que hoy te importen.' },
  { title: 'Energía', figure: 'charging', guide: 'Deslizá el punto o tocá una palabra. Pensá en una semana habitual.' },
  { title: 'Identidad', figure: 'knowing', guide: 'Escribí sobre lo que quieras o tocá un tema para empezar con una pregunta.' },
  { title: 'Vínculos', figure: 'helping', guide: 'Elegí lo primero que te ayuda. Podés aclarar si cambia según la persona.' },
  { title: 'Tiempo', figure: 'timing', guide: 'Elegí una o dos cosas que ocuparon más lugar, aunque hubieras preferido otra cosa.' },
  { title: 'Decisiones', figure: 'walking', guide: 'Tocá las cuatro opciones en orden, empezando por la que suele pesar más. Podés cambiar el orden.' },
  { title: 'Presente', figure: 'placing', guide: 'Elegí la frase que mejor te describe hoy. El dibujo no se interpreta.' },
  { title: 'Cambios', figure: 'changing', guide: 'Pensá en algo que elegiste hacer, dejar o mantener. Si no hubo un cambio, también vale contarlo.' },
] as const;

export const interests = [
  { id: 'make', label: 'Crear algo' },
  { id: 'learn', label: 'Aprender' },
  { id: 'people', label: 'Compartir con otros' },
  { id: 'rest', label: 'Descansar' },
  { id: 'move', label: 'Moverme' },
  { id: 'alone', label: 'Estar a solas' },
];
export const energyLabels = ['A solas', 'Más a solas', 'Las dos por igual', 'Más en compañía', 'En compañía'];
export const wishes: MultiChoiceQuestion = {
  id: prefix + 'wishes', turnIndex: 0, type: 'multi_choice', allowMultiple: true,
  prompt: '¿A qué te gustaría darle más lugar en tu vida?', options: interests,
};
export const energy = {
  id: prefix + 'energy', turnIndex: 1, type: 'polarity',
  prompt: '¿Cómo solés recuperar energía?',
  leftPole: { label: energyLabels[0] }, rightPole: { label: energyLabels[4] },
} as const;
const writing = (index: number, id: string, prompt: string): OpenTextQuestion => ({
  id: prefix + id, turnIndex: index, type: 'open_text', minWords: 10, maxWords: 200, prompt, placeholder: '',
});
export const identity = writing(2, 'identity', '¿Qué se descubre de vos al conocerte mejor?');
export const bonds: MultiChoiceQuestion = {
  id: prefix + 'bonds', turnIndex: 3, type: 'multi_choice', allowMultiple: false,
  prompt: 'Cuando contás algo que te importa, ¿qué buscás en la otra persona?',
  options: [
    { id: 'listen', label: 'Que me escuche sin dar consejos' },
    { id: 'perspective', label: 'Que me muestre otro punto de vista' },
    { id: 'act', label: 'Que pensemos qué hacer' },
    { id: 'presence', label: 'Que me acompañe, incluso en silencio' },
    { id: 'depends', label: 'Depende de con quién hable' },
  ],
};
export const timeSpent: MultiChoiceQuestion = {
  id: prefix + 'time', turnIndex: 4, type: 'multi_choice', allowMultiple: true,
  prompt: 'En las últimas dos semanas, ¿en qué se fue tu tiempo libre?',
  options: [...interests, { id: 'none', label: 'No tuve tiempo libre' }],
};
export const decisions = {
  id: prefix + 'decisions', turnIndex: 5, type: 'ranking',
  prompt: '¿Qué pesa más cuando tomás una decisión importante?',
  instruction: portraitTopics[5].guide, items: [
    { id: 'curiosity', label: 'Lo que me entusiasma' },
    { id: 'future', label: 'Lo que voy a poder sostener' },
    { id: 'others', label: 'Cómo afecta a otras personas' },
    { id: 'freedom', label: 'Cuánta libertad me deja' },
  ],
} satisfies OnboardingQuestion;
export const images = {
  id: prefix + 'present', turnIndex: 6, type: 'metaphor',
  prompt: '¿Qué imagen se parece a tu momento actual?',
  instruction: portraitTopics[6].guide,
  cards: [
    { id: 'bloom', title: 'Un brote', description: 'Estoy empezando algo.', iconHint: 'Plant' },
    { id: 'fork', title: 'Dos caminos', description: 'Estoy entre opciones.', iconHint: 'Path' },
    { id: 'bridge', title: 'Un puente', description: 'Estoy uniendo partes de mi vida.', iconHint: 'Bridge' },
    { id: 'flight', title: 'Una puerta abierta', description: 'Estoy dejando algo atrás.', iconHint: 'Bird' },
  ],
} satisfies OnboardingQuestion;
/** Each option keeps its scene on every question where it appears. */
export const optionFigures: Record<string, FigureName> = {
  make: 'writing', learn: 'studying', people: 'helping', rest: 'pausing', move: 'moving', alone: 'sitting', none: 'timing',
  listen: 'talking', perspective: 'imagining', act: 'walking', presence: 'helping', depends: 'changing',
  bloom: 'budding', fork: 'forking', bridge: 'bridging', flight: 'entering',
};
const energyFigures: FigureName[] = ['sitting', 'sitting', 'charging', 'talking', 'helping'];
// The scene has room for a few words. The complete option stays in the list.
const inShort: Record<string, string> = {
  listen: 'Que me escuche', perspective: 'Otro punto de vista', act: 'Pensar qué hacer', presence: 'Que me acompañe', depends: 'Depende de con quién',
  none: 'Sin tiempo libre',
};

// The final turn in a connected interview asks the conductor for an open
// question. The offline version and the server fallback branch without an LLM.
export const endings = {
  bloom: '¿Qué hacés hoy de otra manera cuando empezás algo nuevo?',
  fork: '¿Qué cambió en la forma en que elegís entre dos cosas que te importan?',
  bridge: '¿Qué dos partes de tu vida querés acercar? ¿Cuándo te salió hacerlo?',
  flight: 'De lo que fuiste dejando atrás, ¿qué te gustaría conservar?',
  priority: '¿Cuándo te resulta más fácil hacer tiempo para algo tuyo? Contá qué cambia esos días.',
  exception: '¿Cuándo elegiste algo distinto de lo que solés priorizar? ¿Qué tuvo de especial esa vez?',
  company: '¿Con quién te sale mostrar una parte de vos que en otros lugares guardás?',
  rhythm: '¿Cómo te das cuenta de que necesitás cambiar el ritmo? Contá qué hacés en ese momento.',
};
// Asked when the person explained their image, so no ending fits it better.
const usualEnding = '¿Qué decisión tomás hoy de otra forma que hace un año?';
const sequence: OnboardingQuestion[] = [wishes, energy, identity, bonds, timeSpent, decisions, images];
export const portraitLength = portraitTopics.length;
export const seedOpening = writing(0, 'seed', '¿Qué parte tuya quedó fuera del texto que trajiste?');
export const seedBond: MultiChoiceQuestion = { ...bonds, turnIndex: 1, id: prefix + 'seed-bonds' };
export function portraitHint(question: OnboardingQuestion) {
  if (question.type === 'ranking' || question.type === 'metaphor') return question.instruction;
  if (question.id === seedOpening.id) return 'Podés elegir una idea que quieras corregir y contar qué hacés en tu vida cotidiana.';
  switch (question.prompt) {
    case endings.company: return 'Podés contar qué cambia en tu manera de hablar o actuar, sin dar nombres.';
    case endings.priority: return 'Puede ser algo de tu rutina, un acuerdo con alguien o una circunstancia que se dio una sola vez.';
    case endings.exception: return 'Si el orden que elegiste no cambia, contá cómo lo sostenés.';
    case endings.rhythm: return 'Pensá en la primera señal que notás y en lo que te ayuda a responder a tiempo.';
    case endings.bridge: return 'Puede haber algo que quieras compartir entre dos espacios y algo que prefieras mantener separado.';
    case endings.flight: return 'Podés hablar de una costumbre, una relación o algo que aprendiste en esa etapa.';
    default: return portraitTopics[portraitIndex(question)].guide;
  }
}

/** The light falls on the topic until there is an answer. Then it falls on
 * what the person chose, in their own words. Nothing here interprets them. */
export function portraitView(q: OnboardingQuestion, answer?: OnboardingAnswer | null): PortraitView {
  const topic: PortraitView = { question: q.id, figure: portraitTopics[portraitIndex(q)].figure };
  if (!answer || answer.questionId !== q.id) return topic;
  if (answer.type === 'open_text') {
    return answer.text.trim() ? { ...topic, figure: q.type === 'open_text' ? topic.figure : 'writing', said: 'Con tus palabras' } : topic;
  }
  if (answer.type === 'polarity') return { ...topic, figure: energyFigures[answer.value / 25] ?? topic.figure, said: energyLabels[answer.value / 25] };
  if (answer.type === 'ranking' && q.type === 'ranking') {
    return { ...topic, said: q.items.find(item => item.id === answer.orderedIds[0])?.label };
  }
  if (answer.type === 'metaphor' && q.type === 'metaphor') {
    return { ...topic, figure: optionFigures[answer.selectedId] ?? topic.figure, said: q.cards.find(card => card.id === answer.selectedId)?.title };
  }
  if (answer.type !== 'multi_choice' || q.type !== 'multi_choice') return topic;
  const labels = answer.selectedIds.flatMap(id => inShort[id] ?? q.options.find(option => option.id === id)?.label ?? []);
  const last = answer.selectedIds.at(-1);
  return last ? { ...topic, figure: optionFigures[last] ?? topic.figure,
    said: labels.join(' y ').replace(/ y (.)/, (_, first: string) => ' y ' + first.toLocaleLowerCase('es')) } : topic;
}

export function isPortraitQuestion(q: OnboardingQuestion | null | undefined) {
  return !!q?.id.startsWith(prefix);
}
export function portraitIndex(q: OnboardingQuestion) {
  if (q.id === seedOpening.id) return 2;
  if (q.id === seedBond.id) return 3;
  if (q.id === prefix + 'seed-end') return 7;
  return q.turnIndex;
}
/** The topic behind a question of this interview, or -1 when the text comes
 * from an older interview, an import or a comparison. */
export function portraitTopicOf(prompt: string) {
  const fixed = sequence.findIndex(question => question.prompt === prompt);
  if (fixed >= 0) return fixed;
  if (prompt === seedOpening.prompt) return 2;
  return prompt === usualEnding || Object.values(endings).includes(prompt) ? 7 : -1;
}
export function portraitClosing(last: OnboardingAnswer | null | undefined, seeded = false, custom?: string) {
  const base = last?.type === 'metaphor' && !last.context && Object.hasOwn(endings, last.selectedId)
    ? endings[last.selectedId as keyof typeof endings] : undefined;
  return writing(seeded ? 2 : 7, seeded ? 'seed-end' : 'change', custom || base || usualEnding);
}
export function portraitStep(index: number, last?: OnboardingAnswer | null, seeded = false) {
  return (seeded ? [seedOpening, seedBond] : sequence)[index] ?? portraitClosing(last, seeded);
}
export function nextPortraitStep(turns: OnboardingTurn[], seeded: boolean) {
  const limit = seeded ? 3 : portraitLength;
  if (turns.length >= limit || turns.some((turn, i) =>
    turn.answer === null || turn.question.id !== portraitStep(i, null, seeded).id)) return null;
  return portraitStep(turns.length, turns.at(-1)?.answer, seeded);
}
export function portraitSelection(q: OnboardingQuestion, ids: string[]) {
  if (q.id !== wishes.id && q.id !== timeSpent.id) return true;
  return ids.length <= 2 && (!ids.includes('none') || ids.length === 1);
}
export function portraitPosition(id: string, value: number) {
  return id === energy.id ? energyLabels[value / 25] : undefined;
}
