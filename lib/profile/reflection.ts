import { z } from 'zod';
import { comparison, contrastAnswers } from '@/lib/onboarding/contrast';
import { personalSources } from '@/lib/onboarding/sources';
import { comparisonLabel } from './comparison-factors';
import { portraitLinks, portraitLinkTitle } from './portrait-links';
import type { EvidenceRanges, OnboardingTurn, PersonalContext, PersonalSource, Reflection } from '@/types';

export const reviewSchema = z.enum(['unreviewed', 'explore', 'known', 'dismissed']);
const id = z.string().regex(/^R(?:[1-9]|1[0-6])$/);
const normalized = (value: string) => value.toLowerCase().normalize('NFD')
  .replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const prose = (limit: number) => z.string().trim().min(15).max(limit).refine(value =>
  !/["“”«»\n<>]|https?:|(?:\b\d+(?:[.,]\d+)?\s*(?:%|\/\d+))|\b(?:sos|siempre|nunca|trastorno|diagn[oó]stico|mbti|big five|jung|arquetipo|r\d+|[EI][NS][FT][JP])\b/iu.test(value));
const statement = prose(320);
const openQuestion = statement.refine(value => /^¿[^?]+\?$/u.test(value));
const hypothesis = z.object({
  idea: statement,
  alternative: statement,
  question: openQuestion,
  trial: prose(520),
}).refine(value => new Set(Object.values(value).map(normalized)).size === 4);
const candidateSchema = z.object({
  idea: z.string(), alternative: z.string(), question: z.string(), trial: z.string(),
  evidence: z.array(z.object({ id, fragment: z.string().trim().min(12).max(200) }).strict()).min(2).max(3),
}).strict();

const stored = z.object({
  kind: z.enum(['comparison', 'model', 'observation']),
  sources: z.array(id).min(1).max(3),
  idea: statement, alternative: statement.nullable(), question: statement, trial: statement,
  review: reviewSchema,
}).strict();

function isSupported(reflection: Reflection, records: PersonalSource[]) {
  if (reflection.kind === 'comparison' && portraitLinkTitle(reflection, records)) {
    // A scale may enter a prompt about energy only as part of the
    // exact rule recomputed from both confirmed answers.
    return portraitLinks(records).some(link =>
      link.sources.join(',') === reflection.sources.join(',') && link.idea === reflection.idea &&
      link.question === reflection.question && link.trial === reflection.trial &&
      link.alternative === reflection.alternative);
  }
  const sources = reflection.sources.map(key => records.find(record => record.id === key));
  if (new Set(reflection.sources).size !== sources.length || !sources.every(s =>
    s && (s.kind === 'writing' || s.kind === 'choice') && s.answer.length > 0)) return false;
  if (reflection.kind === 'observation') return reflection.alternative === null;
  if (sources.length < 2 || !hypothesis.safeParse(reflection).success) return false;
  return reflection.kind !== 'model' || sources.some(s => s?.kind === 'writing');
}

/** Check the persisted envelope again on read. A purged profile, invalid
 * proposal or missing reference must not silently create a fresh idea. */
export function readReflection(raw: unknown, records: PersonalSource[]): Reflection | null {
  const parsed = stored.safeParse((raw as { reflection?: unknown } | null)?.reflection);
  return parsed.success && isSupported(parsed.data, records) ? parsed.data : null;
}

function groundedCandidate(value: unknown, records: PersonalSource[], comparisonId: string | null, target: 'profile' | 'chat' = 'profile'): Reflection | null {
  const parsed = candidateSchema.safeParse(value);
  if (!parsed.success) return null;
  const { evidence, ...copy } = parsed.data;
  // A chat trial can include two observable outcomes. The profile's
  // original length limit and its persisted schema stay unchanged.
  if (target === 'profile' && copy.trial.trim().length > 320) return null;
  const sources = evidence.map(entry => entry.id);
  const reflection: Reflection = { ...copy, sources, review: 'unreviewed', kind: 'model' };
  if (!isSupported(reflection, records) || (comparisonId && !sources.includes(comparisonId))) return null;
  // A model can propose wording but cannot declare evidence. An option
  // must be our actual comparison, never a suggested event or an import.
  const excerpts = new Set<string>();
  const claim = normalized(copy.idea).replace(/^(?:puede que|tal vez|quizas|es posible que) /, '');
  for (const { id, fragment } of evidence) {
    const record = records.find(item => item.id === id);
    if (!record || (record.kind !== 'writing' && id !== comparisonId) || fragment.includes('…') ||
        !record.answer.includes(fragment)) return null;
    const answer = normalized(record.answer);
    if (!claim || !answer || answer.includes(claim) || claim.includes(answer) ||
      (id === comparisonId && normalized(fragment) !== answer)) return null;
    excerpts.add(normalized(fragment));
  }
  return excerpts.size === sources.length ? reflection : null;
}

// Model references are one-based within each answer. Keep the exact UTF-16
// offsets, even if the same sentence occurs more than once. Short sentences
// stay visible as context but cannot authorize a connection on their own.
export function sourcePassages(answer: string) {
  const entries: { start: number; text: string }[] = [];
  for (const m of answer.matchAll(/\S[\s\S]*?(?:[.!?](?=\s|$)|(?=\r?\n|$))/gu)) {
    let start = m.index;
    const end = start + m[0].trimEnd().length;
    while (start < end) {
      let cut = end;
      if (end - start > 200) {
        const space = answer.lastIndexOf(' ', start + 188);
        cut = space >= start + 12 ? space : start + 188;
        if (/[\uD800-\uDBFF]/u.test(answer[cut - 1])) cut--;
      }
      entries.push({ start, text: answer.slice(start,cut).trimEnd() });
      start = cut;
      while (start < end && /\s/u.test(answer[start])) start++;
    }
  }
  return entries;
}

const chatProposal = candidateSchema.extend({
  evidence: z.array(z.object({ id, passage: z.number().int().positive() }).strict()).length(2),
});

/** A new connection needs first-person evidence. The original comparison
 * is eligible only in its confirmed, unqualified form. */
export function connectionSources(context: PersonalContext) {
  if (context.interview !== 'available' || context.reflection?.kind === 'observation') return [];
  const records = context.sources.filter(record => record.kind === 'writing' ||
    (record.kind === 'choice' && !record.note && record.question === comparison.prompt &&
      comparison.options.some(option => option.id !== 'single' && JSON.stringify(option.label) === record.answer)));
  return records.length >= 2 && records.some(record => record.kind === 'writing') ? records : [];
}

/** Use the same literal-fragment checks for a fresh idea in chat. Unlike
 * analysis, a chat turn cannot install or replace the owner's proposal. */
export function chatConnection(value: unknown, context: PersonalContext) {
  const records = connectionSources(context);
  if (!records.length) return null;
  const proposal = chatProposal.safeParse(value);
  if (!proposal.success) return null;
  const pair = records.find(record => record.kind === 'choice' &&
    proposal.data.evidence.some(entry => entry.id === record.id));
  // For new comparisons the model supplies two short factors, not a
  // retelling of where someone did something. The server poses the question.
  const first = comparisonLabel(proposal.data.idea);
  const other = comparisonLabel(proposal.data.alternative);
  if (!first || !other || first === other) return null;
  const question = `¿Qué podría pesar más en este caso, ${first} o ${other}?`;
  const ranges: EvidenceRanges = {};
  const evidence = [];
  for (const { id, passage } of proposal.data.evidence) {
    const record = records.find(item => item.id === id);
    if (!record) return null;
    const span = sourcePassages(record.answer)[passage - 1];
    if (!span) return null;
    evidence.push({ id, fragment: span.text });
    ranges[id] = [span.start, span.start + span.text.length];
  }
  // An optional follow-up can contain an absolute or an assertion.
  // Drop it rather than weakening the rule on the comparison or the trial.
  const followUp = openQuestion.safeParse(proposal.data.question);
  const copy = { ...proposal.data, evidence, idea: `Tal vez influya ${first}.`, alternative: `Quizás influya ${other}.`,
    question: followUp.success ? followUp.data : '¿Qué otra explicación tendría sentido para vos?' };
  const idea = groundedCandidate(copy, records, pair?.id ?? null, 'chat');
  if (!idea || (context.reflection && normalized(context.reflection.idea) === normalized(idea.idea))) return null;
  return { comparison: question, trial: idea.trial, question: idea.question, sources: idea.sources, ranges };
}

// Cross the outcome with the chosen condition. No trait is scored. There
// is no default "insight" for a missing factor or a qualifying free note.
const comparisons: Record<string, Record<string, string>> = {
  result: {
    time: 'Quizás el tiempo disponible cambió el efecto de una misma decisión. Un paso útil al principio puede llegar tarde cuando queda poco margen.',
    company: 'Tal vez la misma iniciativa tuvo otra respuesta según quién estaba presente. Una pista sería lo que hicieron los demás justo después.',
    info: 'Una misma acción puede dar resultados distintos según lo que ya sabías al elegir el momento de hacerla.',
    roles: 'Tal vez hiciste tu parte de manera parecida y lo que cambió fue el momento en que la tarea pasó de una persona a otra.',
  },
  action: {
    time: 'Quizás el tiempo que tenías cambió tu forma de llegar a un resultado parecido. ¿Alguna de las dos maneras te dejó más energía?',
    company: 'Puede que con distintas personas hayas encontrado dos formas de llegar a lo mismo. Podrías elegir la que te resulte más llevadera.',
    info: 'Saber algo antes podría haberte ahorrado pasos, aunque al final hayas llegado a un resultado parecido.',
    roles: 'Podés repartir el trabajo y seguir a cargo de comprobar que se hizo. Tal vez esa segunda tarea quedó en las mismas manos las dos veces.',
  },
  both: {
    time: 'Tal vez disponer de otro plazo te permitió elegir un camino que antes parecía fuera de alcance.',
    company: 'Quizás la presencia de alguien te abrió una opción que antes no habías considerado. ¿Recordás qué alternativas tenías antes de hablar?',
    info: 'Tal vez cambió una decisión temprana al contar con un dato nuevo. Ahí podría empezar la diferencia entre los dos resultados.',
    roles: 'Tal vez la diferencia empezó al decidir quién podía resolver cada paso sin esperar la aprobación del resto.',
  },
  neither: {
    time: 'Quizás el plazo cambió más el esfuerzo que te llevó la tarea que la forma de resolverla.',
    company: 'Podría haber una parte de tu manera de actuar que conservás con distintas personas. ¿Qué decisión pudiste mantener las dos veces?',
    info: 'Tal vez alcanzaba con un dato que ya tenías en ambas ocasiones. Averiguar más podría cambiar tu tranquilidad antes de decidir.',
    roles: 'Quizás el reparto formal cambió y algunas responsabilidades, como acordar cuándo una tarea está lista, siguieron en las mismas manos.',
  },
};

const alternatives: Record<string, string> = {
  time: 'Si una de las tareas era más difícil, esa diferencia también podría explicar cuánto esfuerzo te llevó cada una.',
  company: 'Si ya habías elegido qué hacer antes de hablar con nadie, quizás pesó más el objetivo que tenías en mente.',
  info: 'Tal vez ya tenías una opción preferida y el dato que llegó después te sirvió para confirmar esa elección.',
  roles: 'Si el grupo había acordado que todos revisaran el trabajo, comprobarlo podría ser parte del acuerdo. ¿Quién tenía la última palabra?',
};

const experiments: Record<string, [string, string]> = {
  time: [
    '¿Con más tiempo habrías elegido otro camino o habrías hecho lo mismo con más calma?',
    'En una tarea parecida, reservá unos minutos antes de empezar. Al terminar, fijate si cambió la primera decisión o solo el ritmo.',
  ],
  company: [
    '¿Qué habrías hecho si hubieran estado las mismas personas las dos veces?',
    'La próxima vez, anotá tu primera opción antes de escuchar al resto. Después compará qué mantuviste y qué decidiste cambiar.',
  ],
  info: [
    '¿Qué dato, si lo hubieras tenido antes, podría haber cambiado tu primera decisión?',
    'Antes de empezar algo parecido, anotá qué harías. Buscá un dato que te falte y fijate si cambia tu elección.',
  ],
  roles: [
    '¿Qué pasó con la tarea de verificar que todo estuviera listo cuando se repartió el trabajo?',
    'Al repartir una tarea, acuerden también quién va a avisar cuando esté lista. Fijate si necesitás revisar el avance antes de ese aviso.',
  ],
};

const observations: Record<string, [string, string]> = {
  before: ['¿Qué esperabas conseguir al empezar?', 'Antes de repetirlo, anotá el resultado que esperás. Después marcá qué parte te sorprendió.'],
  decision: ['¿En qué momento todavía podías elegir otro camino?', 'La próxima vez, anotá cuál fue la primera decisión y qué opciones seguían abiertas en ese momento.'],
  other: ['¿Qué decisión dependía de alguien más?', 'En otro encuentro, registrá qué pensabas hacer antes de hablar y qué elegiste después.'],
  after: ['¿Qué cambió justo después de que actuaste?', 'Elegí una señal que puedas comprobar al terminar. Anotá si apareció y cuánto tardó.'],
  unsure: ['¿Qué detalle te ayudaría a reconocer una situación parecida?', 'Cuando vuelva a pasar, anotá qué querías lograr, qué hiciste y qué pasó después.'],
};

/** The comparison comes from actual answered cards, not model output or
 * client-provided labels. A declared absence always wins over a proposal. */
export function createReflection(turns: OnboardingTurn[], texts: string[], proposal: unknown): Reflection | null {
  const records = personalSources(texts);
  const { relation, focus } = contrastAnswers(turns);
  const offset = texts.length - turns.length;
  const pair = records[1 + offset];
  const factor = records[3 + offset];
  if (relation === 'single' && pair) {
    const [question, trial] = observations[focus ?? 'unsure'] ?? observations.unsure;
    return { kind: 'observation', review: 'unreviewed', sources: focus && factor ? [pair.id, factor.id] : [pair.id],
      idea: 'Con una sola ocasión queda abierta una pregunta para la próxima vez.', alternative: null, question, trial };
  }
  const generated = groundedCandidate(proposal, records, relation && pair ? pair.id : null);
  if (generated) return generated;
  const portrait = portraitLinks(records)[0];
  if (portrait) return portrait;
  if (!relation || !pair || !focus || !factor || pair.note || factor.note || !comparisons[relation]?.[focus] || !experiments[focus]) return null;
  const idea = comparisons[relation][focus];
  const alternative = alternatives[focus];
  const [question, trial] = experiments[focus];
  return { kind: 'comparison', review: 'unreviewed', sources: [pair.id, factor.id], idea, alternative, question, trial };
}
