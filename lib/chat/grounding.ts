import { z } from 'zod';
import { activeReflection, citeableSources } from '@/lib/profile/context';
import { chatConnection } from '@/lib/profile/reflection';
import { relatedQuestions } from '@/lib/profile/portrait-links';
import type { PersonalContext, PersonalSource } from '@/types';
import { attributedReply, basisMark, splitReply, unlinkedReply } from './attribution';

const envelope = z.union([z.object({
  reply: z.string().trim().min(1).max(4200),
  basis: z.enum(['message', 'history', 'profile', 'reflection']),
  sources: z.array(z.string().max(3)).max(4),
}).strict(), z.object({ basis: z.literal('connection'), proposal: z.unknown() }).strict()]);

/** Which rule failed. It never carries text from the answer or the profile, so it can be logged. */
export type AttributionFault = 'format' | 'comparison' | 'source' | 'question' | 'quote' | 'basis' | 'questionnaire' | 'code' | 'missing_detail';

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
function verifiedQuotes(text: string, records: (PersonalSource | undefined)[]) {
  const quotes: string[] = [];
  const writings = records.flatMap(record => [
    record?.kind === 'writing' ? record.answer : undefined, record?.note,
  ]).flatMap(value => value ? [value.normalize()] : []);
  const reply = text.replace(/«[^«»]+»|“[^“”]+”|"[^"]+"/gu, marked => {
    const fragment = marked.slice(1, -1).trim().normalize();
    if (!fragment) throw new AttributionError('quote');
    // A sentence quoted after "contaste" may have lost its initial capital.
    // Restore the original spelling before display and persistence. Only the
    // first letter can change case, and the final excerpt must match verbatim.
    const variants = [fragment];
    if (/^[a-záéíóúüñ]/iu.test(fragment)) {
      const first = fragment[0];
      variants.push((first === first.toLowerCase() ? first.toUpperCase() : first.toLowerCase()) + fragment.slice(1));
    }
    const exact = variants.find(value => writings.some(writing => writing.includes(value)));
    if (!exact) throw new AttributionError('quote');
    quotes.push(exact);
    return marked[0] + exact + marked.at(-1);
  });
  return { reply, quotes };
}

// Choices belong to the questionnaire, so they must not be quoted as personal writing.
// Compare full words in a selected option or a named self-report dimension.
function mentionsSelection(text: string, record: PersonalSource) {
  if (record.kind === 'writing') return false;
  const words = (value: string) => value.normalize().toLocaleLowerCase('es').match(/[\p{L}\p{N}]+/gu)?.join(' ') ?? '';
  const body = ' ' + words(text) + ' ';
  const choices = record.kind === 'report'
    ? record.answer.split('\n').map(line => line.split(' · ')[0])
    : record.answer.split(/"\s*[,>]\s*"| — /u);
  return choices.some(option => words(option) && body.includes(' ' + words(option) + ' '));
}

/** Never stream unvalidated references. ID existence is a provenance
 * check, not a judgement that the generated explanation is true. */
export function groundReply(text: string, context: PersonalContext, hasHistory: boolean, requireDetail = false) {
  let value: unknown;
  const wire = text.trim();
  const fenced = /^```(?:json)?[ \t]*\r?\n([\s\S]+)\r?\n```$/iu.exec(wire);
  try { value = JSON.parse(fenced?.[1] ?? wire); } catch { throw new AttributionError('format'); }
  const parsed = envelope.safeParse(value);
  if (!parsed.success) throw new AttributionError('format');
  const { reply: draft, basis, sources, ranges } = renderAnswer(parsed.data, context);
  const allowed = citeableSources(context);
  const records = sources.map(id => allowed.find(record => record.id === id));
  if (records.some(source => !source) || sources.length !== new Set(sources).size) throw new AttributionError('source');
  const { reply, quotes } = sources.length ? verifiedQuotes(draft, records) : { reply: draft, quotes: [] };
  const idea = activeReflection(context);
  const unsupportedQuestion = relatedQuestions(context).some(item =>
    reply.includes(item.question) && (basis !== 'profile' || !item.sources.every(id => sources.includes(id))));
  if (unsupportedQuestion) throw new AttributionError('question');
  if ((basis === 'history' && !hasHistory) ||
    ((basis === 'message' || basis === 'history') !== (sources.length === 0)) ||
    (basis === 'reflection' && (!idea || !idea.sources.every(id => sources.includes(id))))) throw new AttributionError('basis');
  if (/\b(?:en tu cuestionario|tus respuestas al cuestionario|tu resultado en el (?:cuestionario|bfi)|tu promedio de)\b/iu.test(reply) &&
    !sources.includes('BFI')) throw new AttributionError('questionnaire');
  if (/\bR(?:[1-9]|1[0-6])\b|Base de Umbra · /u.test(reply)) throw new AttributionError('code');
  // A comparison must expose a checkable detail, not just a plausible source ID.
  // A structured connection already has two verified, highlighted passages.
  if (requireDetail && !ranges && !quotes.some(q => /\p{L}.*\s+.*\p{L}/u.test(q)) &&
      !records.some(r => r && mentionsSelection(reply, r))) throw new AttributionError('missing_detail');
  return attributedReply(reply, sources, context, ranges);
}

/** Shared by the public example and the owner's chat. Only a comparison requires
 * a link on every answer. A regular turn can still be answered in general terms. */
export function checkChatDraft(text: string, context: PersonalContext,
  options: { hasHistory: boolean; comparison: boolean; retry: boolean }) {
  try {
    const answer = groundReply(text, context, options.hasHistory, options.comparison);
    return splitReply(answer).ids.length ? answer : answer + basisMark('uncited');
  } catch (error) {
    if (options.comparison && options.retry && error instanceof AttributionError) return unlinkedReply();
    throw error;
  }
}
