import { ListChecks } from '@phosphor-icons/react/dist/ssr';
import { TopicIcon } from '@/components/portrait/TopicIcon';
import { portraitTopicOf, portraitTopics } from '@/lib/onboarding/portrait';
import { sourceTag } from '@/lib/profile/context';
import type { PersonalSource } from '@/types';

/** An answer goes by the topic and the sign the person saw while answering.
 * Interviews without topics keep the number of the answer. */
export function SourceName({ source }: { source: PersonalSource }) {
  const topic = portraitTopicOf(source.question);
  return topic < 0 ? <>{source.id === 'BFI' && <ListChecks size={15} weight="fill" aria-hidden="true" />}{sourceTag(source.id)}</> : <><TopicIcon index={topic} size={15} />{portraitTopics[topic].title}</>;
}
