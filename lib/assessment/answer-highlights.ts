import type { BigFiveDimension } from '@/types';
import { BIG_FIVE_LABELS } from '@/lib/dimensions/labels';
import { bfi2sContributions } from './bfi2s';

// Editorial labels for the summary only. The administration, lookup key and
// original wording of all 30 items live in bfi2s.ts. A disagreement is not
// evidence that the opposite behaviour occurs.
const phrasing: Record<number, [agrees: string, disagrees: string]> = {
  1: ['Te reconocés en la compasión.', 'Te identifica poco la idea de ser compasivo/a.'],
  2: ['Sentís que manejás bien el estrés.', 'Te identificás poco con manejar el estrés con calma.'],
  3: ['Solés tratar a los demás con respeto.', 'No te identificaste con la frase sobre el respeto.'],
  4: ['Te reconocés en la constancia.', 'La constancia te describe poco.'],
  5: ['Solés quedarte en silencio.', 'Quedarte en silencio no te describe mucho.'],
  6: ['Te atraen el arte, la música o la literatura.', 'La fascinación por el arte te describe poco.'],
  7: ['Solés tomar el liderazgo.', 'Te identificás poco con liderar.'],
  8: ['Sentís que conservás la calma.', 'Te identificás poco con mantener la calma.'],
  9: ['Solés mantener todo en orden.', 'Tener todo en orden te describe poco.'],
  10: ['Solés sentir mucha energía.', 'Te identificás poco con tener mucha energía.'],
  11: ['Solés terminar lo que empezás.', 'Te reconocés poco en seguir hasta terminar.'],
  12: ['Reconocés momentos de melancolía.', 'La melancolía te describe poco.'],
  13: ['Las ideas abstractas te interesan poco.', 'Marcaste desacuerdo con la idea de que lo abstracto te interese poco.'],
  14: ['Solés pensar bien de la gente.', 'Pensar bien de la gente te describe poco.'],
  15: ['Solés aportar ideas nuevas.', 'Aportar ideas nuevas te describe poco.'],
  16: ['Te resulta natural socializar.', 'Te reconocés poco en la idea de ser sociable.'],
  17: ['Te reconocés en el desorden.', 'El desorden te describe poco.'],
  18: ['Tenés pocos intereses artísticos.', 'No te identificás con tener pocos intereses artísticos.'],
  19: ['Solés mantener el optimismo ante un revés.', 'Te reconocés poco en el optimismo ante un revés.'],
  20: ['Sentís curiosidad por temas muy distintos.', 'Sentir curiosidad por muchos temas te describe poco.'],
  21: ['Notás cambios de humor marcados.', 'Los cambios de humor marcados te describen poco.'],
  22: ['A veces sentís poca compasión por otros.', 'Marcaste desacuerdo con sentir poca compasión por otros.'],
  23: ['A veces te cuesta empezar.', 'Te identificás poco con la dificultad para empezar.'],
  24: ['Percibís menos actividad en vos que en otros.', 'No te identificás con hacer menos que los demás.'],
  25: ['Reconocés algunos descuidos.', 'Los descuidos te describen poco.'],
  26: ['Sentís que tenés poca creatividad.', 'La falta de creatividad te describe poco.'],
  27: ['Solés preocuparte bastante.', 'Preocuparte mucho te describe poco.'],
  28: ['Te cuesta influir en otras personas.', 'Marcaste desacuerdo con la idea de que te cueste influir.'],
  29: ['Reconocés que a veces hablás con brusquedad.', 'Tratar a alguien con brusquedad te describe poco.'],
  30: ['A veces dudás de las intenciones de otros.', 'Desconfiar de las intenciones de otros te describe poco.'],
};

/** One plain name per aspect in the questionnaire, the report and the
 * experimental model. */
export const aspectNames: Record<BigFiveDimension, string> = {
  openness: BIG_FIVE_LABELS.openness.label,
  conscientiousness: BIG_FIVE_LABELS.conscientiousness.label,
  extraversion: BIG_FIVE_LABELS.extraversion.label,
  agreeableness: BIG_FIVE_LABELS.agreeableness.label,
  neuroticism: BIG_FIVE_LABELS.neuroticism.label,
};

// Avoid repeating the same behaviour twice if a separate example exists.
const pairedItems = [[1, 22], [6, 18], [9, 17], [15, 26], [3, 29], [14, 30], [10, 24], [8, 21]];
const related = (a: number, b: number) => pairedItems.some(pair => pair.includes(a) && pair.includes(b));

/** Two examples, never a new test score. Prefer an opposing contribution
 * when possible. Break ties by agreement, then the published key order. */
export function answerHighlights(answers: readonly number[], domain: BigFiveDimension) {
  const [first, ...others] = bfi2sContributions(answers, domain)
    .filter(item => item.response !== 3)
    .sort((a, b) => Math.abs(3 - b.response) - Math.abs(3 - a.response) || b.response - a.response);
  if (!first) return { text: 'En las seis frases elegiste «Neutral, sin opinión».', items: [] as number[] };
  const contrast = others.filter(item => (item.contribution - 3) * (first.contribution - 3) < 0);
  const candidates = contrast.length ? contrast : others;
  const second = candidates.find(item => !related(first.number, item.number)) ?? candidates[0];
  const highlights = second ? [first, second] : [first];
  const text = highlights.map(item => phrasing[item.number][item.response > 3 ? 0 : 1]).join(' ');
  return { text, items: highlights.map(item => item.number) };
}
