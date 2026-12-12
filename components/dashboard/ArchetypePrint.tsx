import type { Archetype } from '@/types';
import styles from './DashboardExperience.module.css';

const figures = {
  hero: '0% 0%', sage: '50% 0%', explorer: '100% 0%',
  creator: '0% 100%', caregiver: '50% 100%', rebel: '100% 100%',
};

export function ArchetypePrint({ archetype }: { archetype: Archetype }) {
  return <span className={styles.figure} aria-hidden="true" style={{ backgroundPosition: figures[archetype] }} />;
}
