import { createSelfReport } from '@/lib/assessment/bfi2s';
import { groundReply } from '@/lib/chat/grounding';
import { attributedReply } from '@/lib/chat/attribution';
import { portraitLength, portraitStep } from '@/lib/onboarding/portrait';
import { serializeDynamicTranscript } from '@/lib/onboarding/serialize';
import { personalSources } from '@/lib/onboarding/sources';
import { personalContext } from '@/lib/profile/context';
import { portraitLinks } from '@/lib/profile/portrait-links';
import { DEMO_PROFILE } from './seed';
import { guidedReply, previewAsks } from './portrait';
import type { DevelopmentArea, OnboardingAnswer, OnboardingTurn, PersonalContext, ReflectionReview } from '@/types';

// This is an authored, fictional case. The parsing, rules, questionnaire
// scoring and reference checks are the same ones the connected views use.
const at = '2026-12-13T14:00:00.000Z';
export const sampleReport = createSelfReport([
  4, 3, 5, 4, 4, 5, 2, 3, 3, 3, 5, 2, 2, 4, 5,
  3, 3, 1, 4, 5, 3, 2, 4, 3, 3, 2, 4, 3, 4, 2,
], at);

export function sampleInterview() {
  const turns: OnboardingTurn[] = [];
  const base = { questionId: '', answeredAt: at };
  const answers: OnboardingAnswer[] = [
    { ...base, type: 'multi_choice', selectedIds: ['make'] },
    { ...base, type: 'polarity', value: 25 },
    { ...base, type: 'open_text', text: 'Me gusta dibujar los negocios del barrio. En los viajes en colectivo miro las persianas y los carteles. Todavía no le mostré a nadie el cuaderno.' },
    { ...base, type: 'multi_choice', selectedIds: ['perspective'] },
    { ...base, type: 'multi_choice', selectedIds: ['learn', 'rest'] },
    { ...base, type: 'ranking', orderedIds: ['future', 'freedom', 'curiosity', 'others'] },
    { ...base, type: 'metaphor', selectedId: 'bloom' },
    { ...base, type: 'open_text', text: 'En vez de anotarme en otro curso de dibujo, le propuse a una amiga salir a dibujar el sábado. Ya elegimos la esquina.' },
  ];
  for (let index = 0; index < portraitLength; index++) {
    const question = portraitStep(index, turns.at(-1)?.answer);
    const answer = { ...answers[index], questionId: question.id };
    turns.push({ question, answer, signals: [], insights: [] });
  }
  return serializeDynamicTranscript(turns).texts;
}

export function sampleProfile(review: ReflectionReview) {
  const inputTexts = sampleInterview();
  const first = portraitLinks(personalSources(inputTexts))[0];
  return { ...DEMO_PROFILE, updatedAt: at, inputTexts,
    analysisRaw: { ...DEMO_PROFILE.analysisRaw, selfReport: sampleReport, reflection: { ...first, review } } };
}

export function sampleContext(review: ReflectionReview) {
  return personalContext(sampleProfile(review));
}

export const interiorPrompts = [
  ...previewAsks,
  { id: 'writing', text: '¿Y lo que escribí?' },
  { id: 'report', text: '¿Qué aporta el cuestionario?' },
] as const;
export type SamplePrompt = typeof interiorPrompts[number]['id'];

export function sampleReply(context: PersonalContext, ask: SamplePrompt, enabled: boolean) {
  if (!enabled) return 'Ahora solo tengo tu pregunta. ¿Qué te gustaría intentar y qué suele pasar justo antes de empezar?';
  if (ask === 'report' && context.sources.some(source => source.id === 'BFI')) {
    return groundReply(JSON.stringify({ basis: 'profile', sources: ['BFI'],
      reply: 'En tu cuestionario te describiste como alguien con interés por las ideas y el arte. Eso cuenta algo de lo que te atrae. Para saber qué te ayuda a empezar hace falta mirar un momento concreto. ¿Cuándo te resultó más fácil dar el primer paso?',
    }), context, false);
  }
  if (context.interview !== 'available') return 'La entrevista está fuera de esta conversación. Podemos explorar una pregunta nueva o mirar el cuestionario por separado.';
  if (ask === 'writing') {
    return groundReply(JSON.stringify({ basis: 'connection', proposal: {
      idea: 'fecha',
      alternative: 'compania',
      trial: 'Elegí una fachada de las que ves desde el colectivo. Si hacen la salida, probá volver por tu cuenta otro sábado a la misma hora. Compará cuánto tardás en abrir el cuaderno.',
      question: '¿Qué pensarías si empezaras igual de rápido en las dos salidas?',
      evidence: [
        { id: 'R3', passage: 2 },
        { id: 'R8', passage: 1 },
      ],
    } }), context, false);
  }
  if (ask === 'report') return 'El ejemplo no tiene un cuestionario disponible.';
  const reply = guidedReply(context, ask, true);
  return attributedReply(reply.text, reply.ids, context);
}

export const sampleReading = `## Apertura

Hay algo que ya hacés antes de abrir el cuaderno. Desde el colectivo elegís en qué persiana o en qué cartel detenerte. Esa parte del dibujo ya tiene lugar en tu rutina.

¿Qué pasaría si al bajar anotaras una sola línea de lo que viste?

## Cómo te movés por el mundo

Preferís recuperar energía a solas. En una conversación importante, en cambio, buscás otro punto de vista. Tal vez te sirva separar dos momentos del dibujo. Primero elegir vos qué mirar y después ver qué eligió alguien más desde la misma esquina.

## Lo que te cuesta

Las últimas semanas dedicaste tiempo a aprender y a descansar. Querías crear algo. Puede que el curso haya sido una forma de prepararte, o que lo hayas disfrutado por el simple hecho de aprender.

Una manera de distinguirlo sería probar un boceto antes de la próxima clase y observar qué dudas aparecen.

## Lo que te mueve

Elegiste primero lo que podrías sostener. La cita del sábado con tu amiga tiene algo que el deseo de dibujar todavía no tenía. Ya tiene día y lugar.

¿Te sirve más que alguien te espere o saber cuándo vas a empezar?

## Lo que queda por explorar

Probá volver a la misma esquina otro día, esta vez por tu cuenta. Compará qué te llamó la atención y qué te ayudó a abrir el cuaderno.

Una sola salida no alcanza para saber si esto se repite. Podés cambiar de idea cuando tengas otro ejemplo.`;

function action(id: string, title: string, description: string, steps: string[]) {
  return { id, title, description, microGoals: steps.map((text, i) => ({ id: id + '-' + i, text, completed: false })) };
}

export function sampleAreas(): DevelopmentArea[] {
  return [
    { id: 'draw', name: 'Pasar de aprender a crear',
      rationale: 'Ana eligió crear algo y contó que pasó parte de la quincena aprendiendo. Estos ejercicios le permiten ver si ya sabe lo suficiente para empezar un dibujo.',
      actions: [
        action('sketch', 'Un boceto de diez minutos', 'Antes de ver otro tutorial, dibujá lo que tengas a la vista. Puede ser la taza de la mesa.', [
          'Elegí un objeto y prepará una hoja.',
          'Dibujalo durante diez minutos con lo que ya sabés.',
          'Anotá qué necesitaste aprender recién después de intentarlo.',
        ]),
        action('walk', 'Caminata sin destino', 'Salí a mirar las fachadas de tu barrio. Buscá un detalle que nunca hayas dibujado.', [
          'Elegí una cuadra que conozcas bien.', 'Frená en un detalle y dibujalo de memoria al volver.',
        ]),
      ] },
    { id: 'show', name: 'Compartir otro punto de vista',
      rationale: 'Ana pidió otra perspectiva al hablar de algo importante. También eligió recuperar energía a solas. La propuesta deja espacio para ambas cosas.',
      actions: [
        action('talk', 'La misma esquina', 'Compará lo que dos personas ven cuando miran desde el mismo lugar.', [
          'Invitá a alguien a elegir un detalle en una esquina.', 'Elijan por separado y cuéntense qué observaron.',
        ]),
        action('write', 'Una nota para después', 'Guardá una primera impresión antes de pedirle su opinión a alguien.', [
          'Anotá qué te llama la atención.', 'Después de la charla, volvé a esa nota. ¿Qué cambió?',
        ]),
      ] },
    { id: 'keep', name: 'Sostener lo que empezaste',
      rationale: 'Al ordenar prioridades, Ana puso primero lo que podría sostener. Un solo intento es una ocasión para observar qué hace más fácil volver.',
      actions: [
        action('again', 'Volver al cuaderno', 'Dejá listo un punto de partida para la próxima vez.', [
          'Al terminar, elegí qué detalle te gustaría retomar.', 'Dejá el cuaderno abierto en esa página.', 'La próxima vez, observá si eso te ayudó a empezar.',
        ]),
      ] },
  ];
}
