import { sourceNames } from '@/lib/profile/context';
import type { PersonalSource } from '@/types';
import styles from './Context.module.css';

export function SourceList({ sources }: { sources: PersonalSource[] }) {
  return <ol className={styles.sources}>{sources.map(source => {
    const title = source.kind === 'report' ? 'BFI-2-S' : `Respuesta ${Number(source.id.slice(1))}`;
    return <li key={source.id}>
      <span>{title} · {sourceNames[source.kind]}</span>
      <p>{source.question}</p>
      <div>{source.answer}</div>
      {source.kind === 'report' && <p>Cada promedio resume seis respuestas sobre cómo te describiste. No es una calificación ni predice lo que vas a hacer.</p>}
      {source.note && <div><span>Tu aclaración</span>{source.note}</div>}
    </li>;
  })}</ol>;
}
