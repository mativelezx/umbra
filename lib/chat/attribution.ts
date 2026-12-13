import type { EvidenceRanges, PersonalContext } from '@/types';

// The existing messages table stores plain text. Append only source IDs, optional offsets
// and a version, never a second copy of a private answer. Old messages
// cannot silently link to different answers after a reassessment.
const marker = '\n\nBase de Umbra · ';
const stamp = /^((?:R(?:[1-9]|1[0-6])|BFI)(?:, (?:R(?:[1-9]|1[0-6])|BFI)){0,3}) · (\d{4}-\d{2}-\d{2}T[\d:.]+Z)(?: · (\d{1,6}-\d{1,6}(?:,\d{1,6}-\d{1,6}){1,2}))?$/;

export function attributedReply(reply: string, ids: string[], context: PersonalContext, ranges?: EvidenceRanges): string {
  if (reply.includes(marker.trim())) throw new Error('invalid_attribution');
  const suffix = ranges ? ' · ' + ids.map(id => ranges[id].join('-')).join(',') : '';
  return ids.length ? reply + marker + ids.join(', ') + ' · ' + new Date(context.updatedAt).toISOString() + suffix : reply;
}

export function splitReply(content: string): { text: string; ids: string[]; version: number | null; ranges?: EvidenceRanges } {
  const index = content.lastIndexOf(marker);
  const match = index >= 0 ? content.slice(index + marker.length).match(stamp) : null;
  if (!match) return { text: content, ids: [], version: null };
  const ids = match[1].split(', ');
  const base = { text: content.slice(0, index), ids, version: Date.parse(match[2]) };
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
  return parsed.version === null || parsed.version === Date.parse(updatedAt) ? parsed.text : null;
}
