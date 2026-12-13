import type { BigFiveDimension } from '@/types';
import { Plate } from '@/components/portrait/Plate';
import styles from './Scores.module.css';

// A stable illustration identifies the topic. Its size and appearance
// never depend on a numerical result.
const plates = { openness: 7, conscientiousness: 6, extraversion: 1, agreeableness: 4, neuroticism: 5 };

export function AspectIllustration({ domain }: { domain: BigFiveDimension }) {
  return <span className={styles.art} aria-hidden="true"><Plate number={plates[domain]} /></span>;
}
