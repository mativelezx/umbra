import { LampDisc } from '@/components/ui/Lamp';
import type { Archetype } from '@/types';
import styles from './Profile.module.css';

/** The person is always the same. The character is only the shadow, and it
 * stays blurred until somebody looks closer. */
export function ArchetypePrint({ archetype }: { archetype: Archetype }) {
  return <LampDisc figure={archetype} wide soft className={styles.figure} />;
}
