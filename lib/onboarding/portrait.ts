import type { MultiChoiceQuestion, OnboardingQuestion, OnboardingTurn, OpenTextQuestion, OnboardingAnswer } from '@/types';

// Versioned question IDs keep in-progress interviews readable. Questions and
// allowed responses originate here, never in a client-supplied transcript.
const prefix = 'umbra-portrait-v1-';
export const portraitTopics = [
  { title: 'Deseos', plate: 0, guide: 'Elegí una o dos cosas que hoy te importen.' },
  { title: 'Energía', plate: 5, guide: 'Deslizá el punto o tocá una palabra. Pensá en una semana habitual.' },
  { title: 'Identidad', plate: 2, guide: 'Escribí sobre lo que quieras o tocá un tema para empezar con una pregunta.' },
  { title: 'Vínculos', plate: 1, guide: 'Elegí lo primero que te ayuda. Podés aclarar si cambia según la persona.' },
  { title: 'Tiempo', plate: 7, guide: 'Elegí una o dos cosas que ocuparon más lugar, aunque hubieras preferido otra cosa.' },
  { title: 'Decisiones', plate: 6, guide: 'Tocá las cuatro opciones en orden, empezando por la que suele pesar más. Podés cambiar el orden.' },
  { title: 'Presente', plate: 3, guide: 'Elegí la frase que mejor te describe hoy. El dibujo no se interpreta.' },
  { title: 'Cambios', plate: 4, guide: 'Pensá en algo que elegiste hacer, dejar o mantener. Si no hubo un cambio, también vale contarlo.' },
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
export const imagePlates = [7, 6, 1, 4] as const;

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

export function portraitIllustration(answer?: OnboardingAnswer | null) {
  if (answer?.type !== 'metaphor' || answer.questionId !== images.id) return undefined;
  return imagePlates[images.cards.findIndex(card => card.id === answer.selectedId)];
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
export function portraitClosing(last: OnboardingAnswer | null | undefined, seeded = false, custom?: string) {
  const base = last?.type === 'metaphor' && !last.context && Object.hasOwn(endings, last.selectedId)
    ? endings[last.selectedId as keyof typeof endings] : undefined;
  return writing(seeded ? 2 : 7, seeded ? 'seed-end' : 'change', custom || base ||
    '¿Qué decisión tomás hoy de otra forma que hace un año?');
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
