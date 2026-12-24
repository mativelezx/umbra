import { portraitTopicOf } from '@/lib/onboarding/portrait';
import { readableAnswer, sourceNames } from '@/lib/profile/context';
import type { EvidenceRanges, PersonalSource } from '@/types';
import { SourceName } from './SourceName';
import styles from './Context.module.css';

function answerText(source: PersonalSource, ranges?: EvidenceRanges) {
  const range = ranges?.[source.id];
  if (!range || range[0] < 0 || range[1] > source.answer.length || range[1] <= range[0]) return readableAnswer(source);
  const [start, end] = range;
  return <>{source.answer.slice(0,start)}<mark>{source.answer.slice(start,end)}</mark>{source.answer.slice(end)}</>;
}

export function SourceList({ sources, ranges }: { sources: PersonalSource[]; ranges?: EvidenceRanges }) {
  return <ol className={styles.sources}>{sources.map(source => {
    const report = source.kind === 'report';
    return <li key={source.id} data-kind={source.kind}>
      <span>{!report && <>{portraitTopicOf(source.question) >= 0 ? <SourceName source={source} /> : `Respuesta ${Number(source.id.slice(1))}`} · </>}{sourceNames[source.kind]}</span>
      {!report && <p>{source.question}</p>}
      <div>{answerText(source, ranges)}</div>
      {report && <p>Cada promedio resume seis respuestas sobre cómo te describiste. No es una calificación ni predice lo que vas a hacer.</p>}
      {source.note && <div><span>Tu aclaración</span>{source.note}</div>}
    </li>;
  })}</ol>;
}
