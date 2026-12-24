'use client';

import { useId, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, X } from '@phosphor-icons/react';
import { TopicIcon } from '@/components/portrait/TopicIcon';
import { portraitTopicOf, portraitTopics } from '@/lib/onboarding/portrait';
import { readableAnswer, sourceNames } from '@/lib/profile/context';
import type { PersonalContext, PersonalSource } from '@/types';
import styles from './Interview.module.css';

const firstPage = 8;

function identify(source: PersonalSource) {
  // Older, imported and custom prompts keep their actual source label.
  const index = portraitTopicOf(source.question);
  return { source, index, label: portraitTopics[index]?.title ?? sourceNames[source.kind] };
}

/** Everything the person said, in their words and in black. The answers behind
 * the current idea are marked; each card opens the complete one. A text brought
 * from another assistant is not one of them: it goes apart, on paper. */
export function InterviewAnswers({ context }: { context: PersonalContext }) {
  const [selected, setSelected] = useState(0);
  const [all, setAll] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const heading = useId();
  const shown = context.sources.filter(s => s.kind !== 'report' && s.answer).map(identify);
  const said = shown.filter(({ source }) => source.kind !== 'import');
  const brought = shown.filter(({ source }) => source.kind === 'import');
  const responses = [...said, ...brought];
  const count = responses.length;
  if (context.interview !== 'available' || !count) return null;
  const linked = (id: string) => context.reflection?.sources.includes(id) === true;
  const { source, label, index: topic } = responses[selected] ?? responses[0];
  const theirs = source.kind !== 'import';

  function open(index: number) {
    setSelected(index);
    dialog.current?.showModal();
  }
  function move(next: number) {
    setSelected((next + count) % count);
    dialog.current?.scrollTo?.(0, 0);
  }
  const card = (item: typeof responses[number], index: number) => <button type="button" key={item.source.id} className={styles.card}
    aria-haspopup="dialog" onClick={() => open(index)}>
    <span className={styles.topic}><TopicIcon index={item.index} /><span>{item.label}</span>
      {linked(item.source.id) && <em>En esta idea</em>}</span>
    <span className={styles.question}>{item.source.question || sourceNames[item.source.kind]}</span>
    <span className={styles.answer} data-long={item.source.answer.length > 90 || undefined}>{readableAnswer(item.source)}</span>
  </button>;
  return <section className={styles.answers} aria-labelledby={heading}>
    {said.length > 0 && <>
      <header>
        <h2 id={heading}>{said.length > 1 ? <>Tus <b>{said.length} respuestas</b></> : <>Tu <b>respuesta</b></>}</h2>
        <p>{said.length > 1 ? 'Tal como las diste. Tocá una para leerla completa.' : 'Tal como la diste. Tocala para leerla completa.'}</p>
      </header>
      <div role="group" aria-label="Respuestas de la entrevista" className={styles.grid}>
        {said.slice(0, all ? said.length : firstPage).map(card)}
      </div>
      {said.length > firstPage && !all && <button type="button" className="quiet-act" onClick={() => setAll(true)}>Ver las {said.length}</button>}
    </>}
    {brought.length > 0 && <div className={styles.brought}>
      <header>
        <h2 id={said.length ? undefined : heading}>Lo trajiste <b>de otra IA</b></h2>
        <p>Lo escribió otro asistente. No cuenta como respuesta tuya.</p>
      </header>
      <div role="group" aria-label="Textos de otra IA" className={styles.grid}>{brought.map((item, index) => card(item, said.length + index))}</div>
    </div>}
    <dialog ref={dialog} className={`window ${styles.reader}`} aria-labelledby={title} onKeyDown={event => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        move(selected + (event.key === 'ArrowLeft' ? -1 : 1));
      }
    }}>
      <header><h2 id={title}>{theirs ? 'Mis respuestas' : 'Lo trajiste de otra IA'}</h2>
        <button type="button" aria-label="Cerrar respuestas" onClick={() => dialog.current?.close()}><X size={20} /></button>
      </header>
      <div className={styles.entry} aria-live="polite" aria-atomic="true">
        <div key={source.id}>
          <p className={styles.topic}><TopicIcon index={topic} /><span>{label}{theirs && ` · ${selected + 1} de ${said.length}`}</span></p>
          <h3>{source.question || sourceNames[source.kind]}</h3>
          <p className={styles.answer} data-long={source.answer.length > 90 || undefined}>{readableAnswer(source)}</p>
          {source.note && <><p>Tu aclaración</p><p className={styles.answer} data-long="true">{source.note}</p></>}
          <p>{sourceNames[source.kind]}{linked(source.id) ? '. Se usó para proponer la idea de tu entrevista.' : '.'}</p>
        </div>
      </div>
      <footer>
        <button type="button" className="quiet-act" onClick={() => move(selected - 1)}><ArrowLeft size={18} /> Anterior</button>
        <button type="button" className="act" onClick={() => move(selected + 1)}>Siguiente <ArrowRight size={18} /></button>
      </footer>
      <p className={styles.hint}>Los textos largos se muestran en fragmentos. Los corchetes indican dónde hubo un recorte.</p>
    </dialog>
  </section>;
}
