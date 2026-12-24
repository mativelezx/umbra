import type { ReactNode } from 'react';
import { readableAnswer } from '@/lib/profile/context';
import type { PersonalSource } from '@/types';
import { SourceName } from './SourceName';
import styles from './Spread.module.css';

/** One sheet in two halves. On the left, what the person said: black, bold and
 * complete. On the right, on paper, whatever came out of it. Used wherever
 * Umbra proposes something, so its origin is always in the same place. */
export function Spread({ title, sources, label, note, brief, children, className = '', ...section }: {
  title: ReactNode; sources: PersonalSource[]; label: string; note?: ReactNode; children: ReactNode; className?: string;
  /** In a list, enough of each answer to recognise it. */
  brief?: boolean;
  'aria-label'?: string; 'aria-labelledby'?: string; 'aria-busy'?: boolean;
}) {
  return <section {...section} className={`${styles.spread} ${className}`} data-alone={!sources.length || undefined}>
    {sources.length > 0 && <div className={styles.said} data-tone="black">
      <h3>{title}</h3>
      <ol aria-label={label} data-brief={brief}>{sources.map(source => <li key={source.id}>
        <span><SourceName source={source} /></span>
        {!brief && <p>{source.question}</p>}
        <div data-long={source.answer.length > 90 || undefined}>{readableAnswer(source)}</div>
        {source.note && !brief && <p>Aclaraste: {source.note}</p>}
      </li>)}</ol>
      {note && <p className={styles.note}>{note}</p>}
    </div>}
    <div className={styles.paper}>{children}</div>
  </section>;
}
