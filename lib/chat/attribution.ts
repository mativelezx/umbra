import type { EvidenceRanges, PersonalContext } from '@/types';

// The existing messages table stores plain text. Append only source IDs, optional offsets
// and a version, never a second copy of a private answer. Old messages
// cannot silently link to different answers after a reassessment.
const marker = '\n\nBase de Umbra · ';
// A reply without citations still records how it was produced, so the label
// survives a reload. Older messages have no record and stay unlabelled.
const plainBasis = { isolated: 'solo mensaje', uncited: 'sin citas', unlinked: 'sin vínculo verificable' } as const;
export type PlainBasis = keyof typeof plainBasis;
export type ReplyBasis = PlainBasis | 'cited';
const stamp = /^((?:R(?:[1-9]|1[0-6])|BFI)(?:, (?:R(?:[1-9]|1[0-6])|BFI)){0,3}) · (\d{4}-\d{2}-\d{2}T[\d:.]+Z)(?: · (\d{1,6}-\d{1,6}(?:,\d{1,6}-\d{1,6}){1,2}))?$/;

/** Suffix for a turn that used only the message, or had the interview and cited nothing. */
export function basisMark(basis: PlainBasis): string {
  return marker + plainBasis[basis];
}

/** Only the application can supply this notice. Never keep the rejected draft. */
export function unlinkedReply() {
  return 'No pude vincular esta respuesta con tu historia. ¿Qué parte de lo que contaste querés que tenga en cuenta?' + basisMark('unlinked');
}

/** A manual toggle and resubmission creates the same side-by-side pair as the repeat button. */
export function repeatsIsolatedQuestion(messages: readonly { role: string; content: string }[], text: string) {
  const question = messages.at(-2);
  const answer = messages.at(-1);
  return question?.role === 'user' && question.content.trim() === text.trim() &&
    answer?.role === 'assistant' && splitReply(answer.content).basis === 'isolated';
}

export function attributedReply(reply: string, ids: string[], context: PersonalContext, ranges?: EvidenceRanges): string {
  if (reply.includes(marker.trim())) throw new Error('invalid_attribution');
  const suffix = ranges ? ' · ' + ids.map(id => ranges[id].join('-')).join(',') : '';
  return ids.length ? reply + marker + ids.join(', ') + ' · ' + new Date(context.updatedAt).toISOString() + suffix : reply;
}

export function splitReply(content: string): { text: string; ids: string[]; version: number | null; ranges?: EvidenceRanges; basis?: ReplyBasis } {
  const index = content.lastIndexOf(marker);
  const tail = index >= 0 ? content.slice(index + marker.length) : '';
  const plain = (Object.keys(plainBasis) as PlainBasis[]).find(key => plainBasis[key] === tail);
  if (plain) return { text: content.slice(0, index), ids: [], version: null, basis: plain };
  const match = tail ? tail.match(stamp) : null;
  if (!match) return { text: content, ids: [], version: null };
  const ids = match[1].split(', ');
  const base = { text: content.slice(0, index), ids, version: Date.parse(match[2]), basis: 'cited' as const };
  if (!match[3]) return base;
  const pairs = match[3].split(',');
  if (pairs.length !== ids.length) return base;
  const ranges: EvidenceRanges = {};
  for (const [i, pair] of pairs.entries()) {
    const [start, end] = pair.split('-').map(Number);
    if (end - start < 12 || end - start > 200) return base;
    ranges[ids[i]] = [start, end];
  }
  return { ...base, ranges };
}

/** Discard an assistant turn if a concurrent profile change has made
 * its reference obsolete, even when database clocks differ slightly. */
export function replyForHistory(content: string, updatedAt: string) {
  const parsed = splitReply(content);
  if (parsed.basis === 'unlinked') return null;
  return parsed.version === null || parsed.version === Date.parse(updatedAt) ? parsed.text : null;
}
