import { createSelfReport } from '@/lib/assessment/bfi2s';
import { groundReply } from '@/lib/chat/grounding';
import { attributedReply } from '@/lib/chat/attribution';
import { endings, portraitClosing, portraitLength, portraitStep } from '@/lib/onboarding/portrait';
import { serializeDynamicTranscript } from '@/lib/onboarding/serialize';
import { personalSources } from '@/lib/onboarding/sources';
import { personalContext } from '@/lib/profile/context';
import { portraitLinks } from '@/lib/profile/portrait-links';
import ana from './ana.json';
import { DEMO_PROFILE } from './seed';
import { guidedReply, previewAsks } from './portrait';
import type { DevelopmentArea, OnboardingAnswer, OnboardingTurn, PersonalContext, ReflectionReview } from '@/types';

// This is an authored, fictional case. The parsing, rules, questionnaire
// scoring and reference checks are the same ones the connected views use.
const at = '2026-12-13T14:00:00.000Z';
export const sampleReport = createSelfReport(ana.answers, at);

export function sampleInterview() {
  const turns: OnboardingTurn[] = [];
  const base = { questionId: '', answeredAt: at };
  const answers: OnboardingAnswer[] = [
    { ...base, type: 'multi_choice', selectedIds: ['make'] },
    { ...base, type: 'polarity', value: 0 },
    { ...base, type: 'open_text', text: ana.third },
    { ...base, type: 'multi_choice', selectedIds: ['perspective'] },
    { ...base, type: 'multi_choice', selectedIds: ['learn', 'rest'] },
    { ...base, type: 'ranking', orderedIds: ['future', 'freedom', 'curiosity', 'others'] },
    { ...base, type: 'metaphor', selectedId: 'bloom' },
    { ...base, type: 'open_text', text: ana.eighth },
  ];
  for (let index = 0; index < portraitLength; index++) {
    const previous = turns.at(-1)?.answer;
    // The connected interview selected this follow-up from the closing prompts.
    const question = index === portraitLength - 1
      ? portraitClosing(previous, false, endings.exception)
      : portraitStep(index, previous);
    const answer = { ...answers[index], questionId: question.id };
    turns.push({ question, answer, signals: [], insights: [] });
  }
  return serializeDynamicTranscript(turns).texts;
}

export function sampleProfile(review: ReflectionReview) {
  const inputTexts = sampleInterview();
  const first = portraitLinks(personalSources(inputTexts))[0];
  return { ...DEMO_PROFILE, updatedAt: at, inputTexts,
    archetype: 'creator' as const, archetypeSecondary: ana.archetypeSecondary,
    jungFunctions: { ...ana.jungFunctions }, bigFive: { ...ana.bigFive },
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
      reply: 'En el cuestionario, tu promedio de Hábitos y tareas fue 3,33 sobre 5. Resume seis respuestas sobre cómo te organizás y sostenés lo que empezás. Podemos mirar si te reconocés en ellas al pensar en la salida del sábado. ¿Cuándo te resultó más fácil dar el primer paso?',
    }), context, false);
  }
  if (context.interview !== 'available') return 'La entrevista está fuera de esta conversación. Podemos explorar una pregunta nueva o mirar el cuestionario por separado.';
  if (ask === 'writing') {
    return groundReply(JSON.stringify({ basis: 'connection', proposal: {
      idea: 'compania',
      alternative: 'mostrar',
      trial: ana.writing.trial,
      question: ana.writing.question,
      evidence: [
        { id: 'R3', passage: 3 },
        { id: 'R8', passage: 1 },
      ],
    } }), context, false);
  }
  if (ask === 'report') return 'El ejemplo no tiene un cuestionario disponible.';
  const reply = guidedReply(context, ask, true);
  return attributedReply(reply.text, reply.ids, context);
}

export const sampleReading = ana.narrative;

// Fresh checkboxes on every visit. No account or session identifiers are bundled.
export function sampleAreas(): DevelopmentArea[] {
  return ana.areas.map(({ name, rationale, sources, actions }, topic) => ({
    id: `ana-${topic}`, name, rationale, sources,
    actions: actions.map(({ title, description, steps }, index) => ({
      id: `ana-${topic}-${index}`, title, description,
      microGoals: steps.map((text, step) => ({
        id: `ana-${topic}-${index}-${step}`, text, completed: false,
      })),
    })),
  }));
}
