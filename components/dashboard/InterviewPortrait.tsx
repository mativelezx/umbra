'use client';

import { useId, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, X } from '@phosphor-icons/react';
import { InteriorPrint, type InteriorSubject } from '@/components/portrait/InteriorPrint';
import { Plate } from '@/components/portrait/Plate';
import { endings, portraitStep, portraitTopics } from '@/lib/onboarding/portrait';
import { sourceNames } from '@/lib/profile/context';
import type { PersonalContext, PersonalSource } from '@/types';
import styles from './InterviewPortrait.module.css';

const images: InteriorSubject[] = ['portrait', 'eye', 'key', 'bridge', 'bloom', 'path', 'moth', 'swallows'];
const questions = portraitTopics.map((_, index) => portraitStep(index).prompt);
const closing: string[] = Object.values(endings);

function identify(source: PersonalSource) {
  // Older, imported and custom prompts keep their actual source label.
  const index = closing.includes(source.question) ? 7 : questions.indexOf(source.question);
  const topic = portraitTopics[index];
  return { source, label: topic?.title ?? sourceNames[source.kind],
    plate: topic?.plate, image: images[index] ?? 'portrait' };
}

export function InterviewPortrait({ context, greeting }: { context: PersonalContext; greeting: ReactNode }) {
  const [selected, setSelected] = useState(0);
  const [hovered, setHovered] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const responses = context.sources.filter(s => s.kind !== 'report' && s.answer).map(identify);
  if (context.interview !== 'available' || !responses.length) return null;
  const linked = (id: string) => context.reflection?.sources.includes(id) === true;
  const current = responses[selected] ?? responses[0];
  const { source } = current;
  const focus = hovered === null ? null : responses[hovered];
  const featured = responses.findIndex(item => linked(item.source.id));
  const first = Math.max(0, featured);
  const count = responses.length;

  function open(index: number) {
    setSelected(index);
    setHovered(null);
    dialog.current?.showModal();
  }
  function move(next: number) {
    setSelected((next + count) % count);
    dialog.current?.scrollTo?.(0, 0);
  }
  return <>
    <div className={styles.title}>
      {greeting}
      <button type="button" onClick={() => open(first)} aria-haspopup="dialog">
        {count > 1 ? `Explorar mis ${count} respuestas` : 'Ver mi respuesta'} <ArrowUpRight size={16} aria-hidden="true" />
      </button>
    </div>
    <div className={styles.chart} data-size={count > 8 ? 'many' : 'few'}>
      <InteriorPrint className="reflection-scene" subject={focus?.image ?? 'portrait'} phase={hovered ?? 0}
        action={{ label: 'Abrir las respuestas de la entrevista', onClick: () => open(first) }} />
      {count <= 8 && <div role="group" aria-label="Respuestas de la entrevista" className={styles.pins}>
        {responses.map(({ source: item, label, plate }, index) => {
          const theta = (index / count) * 2 * Math.PI - Math.PI * .375;
          return <button type="button" key={item.id} className={styles.pin}
            aria-label={`Respuesta ${index + 1}, ${label}${linked(item.id) ? ', usada en esta idea' : ''}`}
            data-source={linked(item.id)} aria-haspopup="dialog" title={label}
            onClick={() => open(index)} onPointerEnter={event => { if (event.pointerType === 'mouse') setHovered(index); }}
            onPointerLeave={() => setHovered(null)} onFocus={() => setHovered(index)} onBlur={() => setHovered(null)}
            style={{ left: (50 + 43.75 * Math.cos(theta)).toFixed(4) + '%', top: (50 + 43.75 * Math.sin(theta)).toFixed(4) + '%' }}>
            {plate !== undefined ? <Plate number={plate} /> : <span>{index + 1}</span>}
          </button>;
        })}
      </div>}
      {count <= 8 && <div className={styles.key} aria-hidden="true">
        {focus ? focus.label + (linked(focus.source.id) ? ' · Usada en esta idea' : '') : 'El borde negro marca las respuestas que se usaron.'}
      </div>}
    </div>
    <dialog ref={dialog} className={styles.dialog} aria-labelledby={title} onKeyDown={event => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        move(selected + (event.key === 'ArrowLeft' ? -1 : 1));
      }
    }}>
      <header><h2 id={title}>Mis respuestas</h2>
        <button type="button" aria-label="Cerrar respuestas" onClick={() => dialog.current?.close()}><X size={19} /></button>
      </header>
      <div className={styles.strip} role="group" aria-label="Elegir respuesta">
        {responses.map(({ source: item, label, plate }, index) =>
          <button key={item.id} type="button" onClick={() => move(index)} aria-label={`Ver ${label}, respuesta ${index + 1}`}
            aria-pressed={index === selected}>
            {plate !== undefined ? <Plate number={plate} /> : index + 1}
          </button>)}
      </div>
      <div className={styles.entry} aria-live="polite" aria-atomic="true">
        <div key={source.id}>
          <p>{current.label} · {selected + 1} de {count}</p>
          <h3>{source.question || sourceNames[source.kind]}</h3>
          <p className={styles.answer}>{source.answer}</p>
          {source.note && <><p>Tu aclaración</p><p className={styles.answer}>{source.note}</p></>}
          <p>{sourceNames[source.kind]}{linked(source.id) ? '. Se usó para proponer la idea de tu entrevista.' : '.'}</p>
        </div>
      </div>
      <footer>
        <button type="button" onClick={() => move(selected - 1)}><ArrowLeft size={18} /> Anterior</button>
        <button type="button" onClick={() => move(selected + 1)}>Siguiente <ArrowRight size={18} /></button>
      </footer>
      <p className={styles.hint}>Los textos largos se muestran en fragmentos. Los corchetes indican dónde hubo un recorte.</p>
    </dialog>
  </>;
}
