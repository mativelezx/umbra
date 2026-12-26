import { z } from 'zod';
import { activeReflection, citeableSources } from '@/lib/profile/context';
import { chatConnection } from '@/lib/profile/reflection';
import { relatedQuestions } from '@/lib/profile/portrait-links';
import type { PersonalContext, PersonalSource } from '@/types';
import { attributedReply } from './attribution';

const envelope = z.union([z.object({
  reply: z.string().trim().min(1).max(4200),
  basis: z.enum(['message', 'history', 'profile', 'reflection']),
  sources: z.array(z.string().max(3)).max(4),
}).strict(), z.object({ basis: z.literal('connection'), proposal: z.unknown() }).strict()]);

/** Which rule failed. It never carries text from the answer or the profile, so it can be logged. */
export type AttributionFault = 'format' | 'comparison' | 'source' | 'question' | 'quote' | 'basis' | 'questionnaire' | 'code';

export class AttributionError extends Error {
  constructor(readonly fault: AttributionFault) { super('invalid_attribution'); }
}

function renderAnswer(value: z.infer<typeof envelope>, context: PersonalContext) {
  if (value.basis !== 'connection') return { ...value, ranges: undefined };
  const idea = chatConnection(value.proposal, context);
  if (!idea) throw new AttributionError('comparison');
  return { basis: value.basis, sources: idea.sources, ranges: idea.ranges,
    reply: [idea.comparison, idea.trial, idea.question].join('\n\n') };
}

// Only the respondent's own words can appear as a direct quote. Do not
// stitch excerpts across records, treat choices as authored, or accept a
// verbatim excerpt from an answer missing from the citation panel.
function supportsQuotes(text: string, records: (PersonalSource | undefined)[]) {
  const spans = text.matchAll(/«([^«»]+)»|“([^“”]+)”|"([^"]+)"/gu);
  for (const [, angle, curved, straight] of spans) {
    const fragment = (angle ?? curved ?? straight).trim().normalize();
    if (!fragment || !records.some(record => record && (
      (record.kind === 'writing' && record.answer.normalize().includes(fragment)) ||
      record.note?.normalize().includes(fragment)
    ))) return false;
  }
  return true;
}

/** Never stream unvalidated references. ID existence is a provenance
 * check, not a judgement that the generated explanation is true. */
export function groundReply(text: string, context: PersonalContext, hasHistory: boolean) {
  let value: unknown;
  const wire = text.trim();
  const fenced = /^```(?:json)?[ \t]*\r?\n([\s\S]+)\r?\n```$/iu.exec(wire);
  try { value = JSON.parse(fenced?.[1] ?? wire); } catch { throw new AttributionError('format'); }
  const parsed = envelope.safeParse(value);
  if (!parsed.success) throw new AttributionError('format');
  const { reply, basis, sources, ranges } = renderAnswer(parsed.data, context);
  const allowed = citeableSources(context);
  const records = sources.map(id => allowed.find(record => record.id === id));
  const idea = activeReflection(context);
  const unsupportedQuestion = relatedQuestions(context).some(item =>
    reply.includes(item.question) && (basis !== 'profile' || !item.sources.every(id => sources.includes(id))));
  if (records.some(source => !source) || sources.length !== new Set(sources).size) throw new AttributionError('source');
  if (unsupportedQuestion) throw new AttributionError('question');
  if (sources.length > 0 && !supportsQuotes(reply, records)) throw new AttributionError('quote');
  if ((basis === 'history' && !hasHistory) ||
    ((basis === 'message' || basis === 'history') !== (sources.length === 0)) ||
    (basis === 'reflection' && (!idea || !idea.sources.every(id => sources.includes(id))))) throw new AttributionError('basis');
  if (/\b(?:en tu cuestionario|tus respuestas al cuestionario|tu resultado en el (?:cuestionario|bfi)|tu promedio de)\b/iu.test(reply) &&
    !sources.includes('BFI')) throw new AttributionError('questionnaire');
  if (/\bR(?:[1-9]|1[0-6])\b|Base de Umbra · /u.test(reply)) throw new AttributionError('code');
  return attributedReply(reply, sources, context, ranges);
}
