'use client';

import { useEffect, useRef } from 'react';
import { ChatText, User } from '@phosphor-icons/react';
import { citeableSources, readableAnswer } from '@/lib/profile/context';
import type { PersonalContext } from '@/types';
import { SourceName } from './SourceName';
import styles from './HistoryPanel.module.css';

/** What the assistant can read, always in sight. The answers behind the last
 * reply light up; with the setting off the panel goes blank, as the prompt does. */
export function HistoryPanel({ context, enabled, cited, onEnable, example }: {
  context: PersonalContext; enabled: boolean; cited: readonly string[]; onEnable: (value: boolean) => void; example?: boolean;
}) {
  const list = useRef<HTMLOListElement>(null);
  const key = cited.join();
  useEffect(() => {
    const frame = list.current;
    const first = frame?.querySelector<HTMLElement>('[data-cited=true]');
    if (!frame || !first) return;
    frame.scrollTo?.({ top: first.offsetTop - 12, behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }, [key]);
  const available = citeableSources(context);
  // What it used goes first: on a low screen the last answers would light up out of sight.
  const used = available.filter(source => cited.includes(source.id));
  const sources = [...used, ...available.filter(source => !used.includes(source))];
  const owner = example ? 'La historia de Ana' : 'Tu historia';
  return <section className={styles.panel} data-on={enabled} aria-label={owner}>
    <div className={styles.dark} aria-hidden="true" />
    {enabled ? <div className={styles.inside} key="on">
      <h2><User size={20} weight="fill" aria-hidden="true" /> {owner}</h2>
      <p>{sources.length ? 'Esto puede leer. Lo que use para responder se prende.' : 'Todavía no hay respuestas para usar.'}</p>
      <ol ref={list} data-lit={cited.length > 0} tabIndex={sources.length > 4 ? 0 : undefined} aria-label="Respuestas disponibles">
        {sources.map(source => <li key={source.id} data-cited={cited.includes(source.id)}>
          <span><SourceName source={source} />{cited.includes(source.id) && <em className="sr-only">, usada en la última respuesta</em>}</span>
          <p>{readableAnswer(source)}</p>
        </li>)}
      </ol>
    </div> : <div className={styles.inside} key="off">
      <h2><ChatText size={20} weight="fill" aria-hidden="true" /> Hoja en blanco</h2>
      <p>Solo ve lo que escribís ahora. No lee {example ? 'la entrevista' : 'tu entrevista'} ni los mensajes anteriores.</p>
      <button type="button" className="quiet-act" onClick={() => onEnable(true)}>Prender {example ? 'su historia' : 'mi historia'}</button>
    </div>}
  </section>;
}
