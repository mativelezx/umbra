import type { ReactNode } from 'react';
import styles from './Profile.module.css';

/** A closed row that says what is inside before asking for a click. */
export function Fold({ title, hint, children }: { title: string; hint: string; children: ReactNode }) {
  return <details className={styles.fold}>
    <summary><span><b>{title}</b><span>{hint}</span></span></summary>
    <div>{children}</div>
  </details>;
}
