import type { ReactNode } from 'react';
import Link from 'next/link';
import { Room } from '@/components/layout/Room';
import type { FigureName } from '@/types';
import styles from './Legal.module.css';

/** A long text beside its own index. Nothing is folded away: a person has to be
 * able to read all of it, search it and print it. */
export function LegalPage({ figure, history, phrase, title, revision, intro, sections, other }: {
  figure: FigureName; history: boolean; phrase: ReactNode; title: string; revision: string; intro: string;
  sections: { id: string; title: string; text: string[] }[]; other: { href: string; label: string };
}) {
  return <Room wide steady figure={figure} history={history} title={phrase}
    extra={<nav aria-label="Partes del texto" className={styles.index}>
      <ul>{sections.map(({ id, title: name }) => <li key={id}><a href={`#${id}`}>{name}</a></li>)}</ul>
    </nav>}>
    <article className={styles.text}>
      <p className={styles.other}><span>{revision}</span><Link href={other.href}>{other.label}</Link></p>
      <h1>{title}</h1>
      <p>{intro}</p>
      {sections.map(({ id, title: name, text }) => <section key={id} id={id}>
        <h2>{name}</h2>
        {text.map(paragraph => <p key={paragraph.slice(0, 40)}>{paragraph}</p>)}
      </section>)}
    </article>
  </Room>;
}
