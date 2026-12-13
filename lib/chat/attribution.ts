import type { PersonalContext } from '@/types';

// The existing messages table stores plain text. Append only source IDs
// and a version, never a second copy of a private answer. Old messages
// cannot silently link to different answers after a reassessment.
const marker = '\n\nBase de Umbra · ';
const stamp = /^((?:R(?:[1-9]|1[0-6])|BFI)(?:, (?:R(?:[1-9]|1[0-6])|BFI)){0,3}) · (\d{4}-\d{2}-\d{2}T[\d:.]+Z)$/;

export function attributedReply(reply: string, ids: string[], context: PersonalContext): string {
  if (reply.includes(marker.trim())) throw new Error('invalid_attribution');
  return ids.length ? reply + marker + ids.join(', ') + ' · ' + new Date(context.updatedAt).toISOString() : reply;
}

export function splitReply(content: string): { text: string; ids: string[]; version: number | null } {
  const index = content.lastIndexOf(marker);
  const match = index >= 0 ? content.slice(index + marker.length).match(stamp) : null;
  if (!match) return { text: content, ids: [], version: null };
  return { text: content.slice(0, index), ids: match[1].split(', '), version: Date.parse(match[2]) };
}

/** Discard an assistant turn if a concurrent profile change has made
 * its reference obsolete, even when database clocks differ slightly. */
export function replyForHistory(content: string, updatedAt: string) {
  const parsed = splitReply(content);
  return parsed.version === null || parsed.version === Date.parse(updatedAt) ? parsed.text : null;
}
