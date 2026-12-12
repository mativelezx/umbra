import styles from './PrintSeal.module.css';

// Centres in the original 1536 × 1024 print. The crop is a 412px circle.
const seals = { walking: [287,267], eating: [766,267], talking: [1244,267], helping: [288,756], writing: [766,756], pausing: [1244,756] } as const;
export type PrintSubject = keyof typeof seals;

export function PrintSeal({ subject, size }: { subject: PrintSubject; size?: number }) {
  const [x,y] = seals[subject];
  return <span className={styles.seal} style={{
    width: size, height: size,
    backgroundPosition: `${(x - 206) / (1536 - 412) * 100}% ${(y - 206) / (1024 - 412) * 100}%`,
  }} aria-hidden="true" />;
}
