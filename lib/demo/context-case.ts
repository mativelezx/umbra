import type { OnboardingQuestion, OnboardingTurn, PersonalContext, ReflectionReview } from '@/types';
import { analysisSources } from '@/lib/onboarding/serialize';
import { comparison, nextContrastQuestion } from '@/lib/onboarding/contrast';
import { createSelfReport } from '@/lib/assessment/bfi2s';
import { createReflection } from '@/lib/profile/reflection';
import { activeReflection, personalContext } from '@/lib/profile/context';
import { groundReply } from '@/lib/chat/grounding';
import { splitReply } from '@/lib/chat/attribution';

export const episodes = [
  { title: 'Organizar una salida', text: 'Quería disfrutar de una caminata con amigos. Reservé, armé el recorrido y pasé la mañana pendiente de que llegaran todos.' },
  { title: 'Preparar una entrega', text: 'Quería terminar una presentación con mi equipo. Repartimos las diapositivas y a la noche volví a abrir el archivo para revisar cada una.' },
];
const start: OnboardingQuestion = {
  id: 'example-episode', type: 'open_text', turnIndex: 0, prompt: '¿Qué querías lograr y qué hiciste?',
  minWords: 10, maxWords: 200, placeholder: '',
};
const at = '2026-12-13T00:00:00.000Z';

// This fictional questionnaire is independent of the interview choices.
// Its five means go through the same scoring code as an owner's report.
export const exampleReport = createSelfReport([
  4, 3, 4, 4, 3, 5, 2, 3, 4, 4, 5, 2, 2, 4, 5,
  3, 2, 2, 4, 5, 3, 1, 3, 3, 2, 2, 4, 3, 2, 3,
], at);

/** Prepared public examples. No personal text, storage, model or network. */
export function exampleTurns(choices: string[]) {
  const turns: OnboardingTurn[] = [];
  for (const value of choices) {
    const q = turns.length ? nextContrastQuestion(turns, false) : start;
    if (!q) break;
    const base = { questionId: q.id, answeredAt: at };
    turns.push({ question: q, signals: [], insights: [], answer:
      q.type === 'open_text' ? { ...base, type: 'open_text', text: episodes[Number(value)].text }
        : q.type === 'polarity' ? { ...base, type: 'polarity', value: Number(value) }
          : { ...base, type: 'multi_choice', selectedIds: [value] } });
  }
  return turns;
}

export function exampleContext(choices: string[], review: ReflectionReview, includeReport = false): PersonalContext {
  const turns = exampleTurns(choices);
  const texts = analysisSources({ turns, status: 'completed', flags: {} })?.texts ?? [];
  const reflection = createReflection(turns, texts, null);
  return personalContext({
    id: 'example-only', updatedAt: at, inputTexts: texts,
    analysisRaw: {
      ...(reflection ? { reflection: { ...reflection, review } } : {}),
      ...(includeReport ? { selfReport: exampleReport } : {}),
    },
  });
}

const bridges: Record<string, string> = {
  result: 'Si con una acción parecida cambió el resultado, vale la pena mirar qué cambió alrededor.',
  action: 'Si actuaste distinto y el resultado se pareció, vale la pena buscar qué se mantuvo.',
  both: 'Cambiaron la acción y el resultado. Para distinguirlos, podemos mirar qué pasó antes de que eligieras.',
  neither: 'Aunque hiciste algo parecido y obtuviste un resultado similar, pudo variar el esfuerzo que te llevó.',
};

export function exampleReply(context: PersonalContext, ask: 'why' | 'next' | 'report', enabled: boolean) {
  const idea = activeReflection(context);
  const answer = (reply: string, ids: string[], basis: 'reflection' | 'profile') =>
    splitReply(groundReply(JSON.stringify({ reply, basis, sources: ids }), context, false));
  if (!enabled) return splitReply('Para responder solo con tu mensaje necesito un ejemplo. ¿Qué decisión querés entender?');
  if (ask === 'report') {
    if (!context.sources.some(entry => entry.id === 'BFI')) return splitReply('Falta el cuestionario. Podemos seguir con lo que elijas contar.');
    const description = 'En tus respuestas al cuestionario te reconociste en la organización y la constancia.';
    if (!idea) {
      return answer(`${description} Si te sirve tener un plan, podemos poner por escrito dos pasos para algo que quieras resolver. ¿Te serviría eso o preferís ir pensando en voz alta?`, ['BFI'], 'profile');
    }
    const opening = context.sources.find(source => source.id === 'R1')?.answer;
    const limit = opening === episodes[1].text ? 'por qué volviste a abrir el archivo' : 'por qué estuviste pendiente de las llegadas';
    return answer(`${description} Eso no explica ${limit}.\n\n${idea.trial} ¿Preferís dejarlo anotado de antemano o decidir en el momento?`,
      ['R1', ...idea.sources, 'BFI'], 'reflection');
  }
  if (context.interview === 'dismissed') return splitReply('Dejaste afuera la entrevista. ¿Qué te gustaría pensar hoy? Podemos empezar de cero.');
  if (!idea) {
    if (context.reflection?.review === 'known') {
      if (context.reflection.kind === 'observation') {
        return answer(ask === 'why' ? '¿Qué detalle de esa única ocasión te quedó dando vueltas que todavía no pudiste explicar?'
          : 'Al terminar una situación parecida, anotá qué pasó justo después de tu primera decisión. Así vas a tener dos casos para comparar.', ['R1', 'R2'], 'profile');
      }
      return answer(ask === 'why' ? 'Probemos con una excepción. ¿Recordás una tercera ocasión en la que la misma decisión te haya requerido un esfuerzo distinto?'
        : 'Elegí una excepción. Anotá qué hiciste justo antes de que cambiara el resultado. ¿Podrías repetir ese paso la próxima vez?', ['R1', 'R2'], 'profile');
    }
    return answer(ask === 'why' ? 'Falta una diferencia concreta para contrastar las dos ocasiones. ¿Qué ocurrió justo antes de decidir en cada una?'
      : 'Probá reconstruir el minuto anterior a cada decisión. ¿Qué alternativas estaban disponibles en una ocasión y en la otra?', ['R1', 'R2', 'R4'], 'profile');
  }
  const first = context.sources.find(source => source.id === 'R1');
  const choice = context.sources.find(source => source.id === 'R2')?.answer;
  const relation = comparison.options.find(option => JSON.stringify(option.label) === choice);
  const specific = first?.answer === episodes[0].text ? 'la caminata' : 'la presentación';
  const margin = context.sources.find(source => source.id === 'R3')?.answer ?? '';
  const agency = margin.includes('más') ? 'Esa otra vez marcaste más margen para decidir.'
    : margin.includes('menos') ? 'Esa otra vez marcaste menos margen para decidir.'
      : 'Marcaste un margen parecido para decidir en ambas ocasiones.';
  const detail = specific === 'la caminata' ? 'Querías disfrutar de la caminata y terminaste pendiente de las llegadas.'
    : 'Repartiste las diapositivas y después volviste a revisar todas.';
  const why = idea.kind === 'observation'
    ? `En el caso de ${specific}, elegiste trabajar con una sola experiencia. Para entender qué se repite, primero necesitaríamos otro ejemplo. ${idea.question}`
    : `${detail} ${relation ? bridges[relation.id] : ''} ${agency}\n\n${idea.alternative}`;
  const next = idea.kind === 'observation' ? `${idea.trial} ¿Qué te gustaría poder comparar después?`
    : `${idea.trial} Si pasa algo distinto de lo que esperabas, ¿qué cambiarías de la explicación inicial?`;
  const ids = ['R1', ...idea.sources];
  if (idea.kind === 'comparison') ids.push('R3');
  return answer(ask === 'why' ? why : next, ask === 'why' ? ids : idea.sources, 'reflection');
}
