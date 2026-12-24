import { groundReply } from '@/lib/chat/grounding';
import { splitReply } from '@/lib/chat/attribution';
import { portraitStep, wishes } from '@/lib/onboarding/portrait';
import { serializeDynamicTranscript } from '@/lib/onboarding/serialize';
import { personalSources } from '@/lib/onboarding/sources';
import { portraitLinks } from '@/lib/profile/portrait-links';
import { activeReflection } from '@/lib/profile/context';
import type { OnboardingAnswer, PersonalContext, PersonalSource, ReflectionReview } from '@/types';

// Free writing never enters this self-contained preview's rules or chat.
// Do not collapse the original question IDs when someone skips a note.
export function previewRecords(answers: (OnboardingAnswer | null)[]): PersonalSource[] {
  return answers.flatMap((answer, i) => {
    if (!answer || answer.type === 'open_text' || answer.context) return [];
    const question = portraitStep(i, answers[i - 1]);
    const { texts } = serializeDynamicTranscript([{ question, answer, signals: [], insights: [] }]);
    return personalSources(texts).map(record => ({ ...record, id: `R${i + 1}` }));
  });
}
export function previewContext(records: PersonalSource[], index: number, review: ReflectionReview): PersonalContext {
  const link = portraitLinks(records)[index];
  return { profileId: 'local-preview', updatedAt: '2026-12-13T00:00:00.000Z',
    interview: review === 'dismissed' ? 'dismissed' : 'available',
    sources: review === 'dismissed' ? [] : records,
    reflection: link ? { ...link, review } : null };
}

export const previewAsks = [
  { id: 'why', text: '¿Qué relacionaste?' }, { id: 'other', text: '¿Y si fuera otra cosa?' },
  { id: 'try', text: '¿Cómo lo pruebo?' },
] as const;

export function guidedReply(context: PersonalContext, ask: typeof previewAsks[number]['id'], enabled: boolean) {
  if (!enabled) return splitReply('Respondo solo con tu mensaje, sin mirar lo que elegiste antes. Pensá en una decisión reciente. ¿Qué opciones tenías?');
  if (context.interview === 'dismissed') return splitReply('Dejaste afuera la entrevista. Podemos partir de otra pregunta. ¿Qué te gustaría poder elegir con más libertad?');
  const current = activeReflection(context);
  const link = context.reflection;
  if (!link) return splitReply('Faltan dos elecciones que se puedan comparar. Podés volver a las preguntas o dejarlo acá.');
  const sources = link.sources.map(id => context.sources.find(item => item.id === id));
  const deciding = sources[0]?.kind === 'ranking';
  const time = sources[0]?.question === wishes.prompt;
  const answer = (i: number) => sources[i]?.answer.replace(/"/g, '').replace(' (punto medio)', '').toLocaleLowerCase('es-AR');
  // Two choices read as «crear algo y moverte», in the second person.
  const choices = (i: number) => answer(i)?.replace(', ', ' y ').replace('moverme', 'moverte');
  const known = deciding ? {
    why: 'Pensá en la última elección que te sorprendió. ¿Qué pesó más de lo que habrías esperado?',
    other: '¿Hay alguna decisión que tomarías de otra forma si fuera solo por un mes?',
    try: 'Probá mirar la misma decisión dando más lugar a tu segunda prioridad. ¿Qué cambiarías?',
  } : time ? {
    why: 'Probemos con una excepción. ¿Qué cosa que te importa hacés incluso en una semana muy ocupada?',
    other: 'Si tenés tiempo y aun así no elegís ese plan, ¿hay algo que disfrutás más de lo que pensabas?',
    try: 'Elegí algo a lo que ya le hacés lugar. Identificá quién lo propone, cuándo sucede y qué tenés preparado. ¿Qué podrías tomar prestado de ahí?',
  } : {
    why: 'Busquemos una excepción. ¿Recordás una conversación que te ayudó y a la vez te dejó con ganas de estar a solas?',
    other: '¿Cambia lo que buscás en un encuentro cuando se trata de celebrar algo?',
    try: 'En las próximas dos charlas, fijate si cambia lo que pedís cuando cambia el tema, aunque sea con la misma persona.',
  };
  const why = deciding
    ? `Al ordenar las opciones pusiste primero ${answer(0)?.split(' > ')[0]}. Para este momento elegiste la imagen con la frase ${sources[1]?.answer.split(' — ')[1]?.replace(/\.$/, '').toLocaleLowerCase('es-AR')}. Tomé esa frase. El dibujo no aporta información sobre tu personalidad. ¿En qué decisión concreta pensabas?`
    : time
    ? `Al pensar en lo que querés elegiste ${choices(0)}. ${answer(1)?.startsWith('no tuve') ? 'Al recordar las dos semanas anteriores, contaste que no tuviste tiempo libre' : `Al recordar las dos semanas anteriores, marcaste ${choices(1)}`}. Una elección habla de un deseo y la otra de un período concreto. ¿Esas semanas se parecieron al resto del año?`
    : `Para recuperar energía elegiste ${answer(0)}. Sobre lo que necesitás al hablar de algo importante, respondiste: ${answer(1)}. Son dos necesidades que pueden convivir. ¿Cómo cambian según la persona con la que estés?`;
  const reply = !current ? known[ask] : ask === 'why' ? why : ask === 'other'
    ? `${current.alternative}\n\n${current.question}`
    : `${current.trial}\n\n${deciding ? '¿Qué te gustaría observar antes de decidir?' : time ? '¿Qué te haría cambiar de idea después de probarlo?' : '¿Qué tendría que pasar para que elijas hacerlo de otra manera?'}`;
  return splitReply(groundReply(JSON.stringify({ basis: current ? 'reflection' : 'profile', reply, sources: link.sources }), context, false));
}
