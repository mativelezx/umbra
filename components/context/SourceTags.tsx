import { Tag } from '@phosphor-icons/react/dist/ssr';
import { sourceTag } from '@/lib/profile/context';
import type { PersonalSource } from '@/types';
import { SourceName } from './SourceName';
import styles from './Context.module.css';

/** Names the answers behind a suggestion. Without a recorded source it stays
 * silent, so a tag never suggests support that nobody checked. */
export function SourceTags({ ids, sources = [] }: { ids?: string[]; sources?: PersonalSource[] }) {
  const known = (ids ?? []).filter(id => /^(?:R\d+|BFI)$/.test(id));
  if (!known.length) return null;
  return <p className={styles.tags}>De dónde salió:{' '}
    {known.map(id => {
      const source = sources.find(item => item.id === id);
      return <span key={id}>{source ? <SourceName source={source} /> : <><Tag size={14} weight="fill" aria-hidden="true" />{sourceTag(id)}</>}</span>;
    })}
  </p>;
}
