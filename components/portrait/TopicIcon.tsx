import type { Icon } from '@phosphor-icons/react';
import { ArrowsClockwise, Clock, Fingerprint, Lightning, MapPin, Signpost, Star, Users } from '@phosphor-icons/react/dist/ssr';

const icons: Icon[] = [Star, Lightning, Fingerprint, Users, Clock, Signpost, MapPin, ArrowsClockwise];

/** One sign for each of the eight topics, wherever the interview appears. */
export function TopicIcon({ index, size = 20 }: { index: number; size?: number }) {
  const Sign = icons[index];
  return Sign ? <Sign size={size} weight="fill" aria-hidden="true" /> : null;
}
