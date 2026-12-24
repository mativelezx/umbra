'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight } from '@phosphor-icons/react';
import { Room } from '@/components/layout/Room';
import type { FigureName } from '@/types';
import { Activities, BigFive, Jung } from './Readings';
import { chapters, Situation } from './Situation';
import styles from './Guide.module.css';

type Subject = { id: string; label: string; scene?: { figure: FigureName; history: boolean; title: ReactNode } };

const subjects: Subject[] = [
  // The scene of the first subject belongs to each of its four parts.
  { id: 'como', label: 'Cómo funciona' },
  { id: 'pilares', label: 'El cuestionario', scene: { figure: 'answering', history: true, title: <>Cinco aspectos. <b>Treinta frases.</b></> } },
  { id: 'jung', label: 'Las ideas de Jung', scene: { figure: 'imagining', history: true, title: <>Cuatro preguntas. <b>Ninguna etiqueta.</b></> } },
  { id: 'actividades', label: 'Las actividades', scene: { figure: 'moving', history: true, title: <>Cerrá la app <b>y probá algo.</b></> } },
];

/** One light over four readings. Ordinary fragment links work in the original,
 * unenhanced document; once mounted a single subject stays open and history
 * and shared addresses keep working. */
export function Guide() {
  const [current, setCurrent] = useState<number | null>(null);
  const [chapter, setChapter] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const tabs = useRef<HTMLElement>(null);
  const active = current ?? 0;

  useEffect(() => {
    let frame = 0;
    function visit() {
      const index = subjects.findIndex(({ id }) => id === window.location.hash.slice(1));
      setCurrent(Math.max(0, index));
      if (index < 0) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        // By name: on arrival the other subjects may still be on the page.
        root.current?.querySelector<HTMLElement>(`#${subjects[index].id} h2`)?.focus({ preventScroll: true });
        window.scrollTo({ top: 0, behavior: 'instant' });
      });
    }
    visit();
    window.addEventListener('hashchange', visit);
    return () => { window.removeEventListener('hashchange', visit); cancelAnimationFrame(frame); };
  }, []);
  // On a phone the four subjects are wider than the screen.
  useEffect(() => {
    const row = tabs.current;
    const tab = row?.children[active] as HTMLElement | undefined;
    if (row && tab) row.scrollTo?.({ left: tab.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2, behavior: 'instant' });
  }, [active]);

  function turn(next: number) {
    setChapter(next);
    requestAnimationFrame(() => {
      root.current?.querySelector<HTMLElement>('#como h2')?.focus({ preventScroll: true });
      if (window.scrollY) window.scrollTo({ top: 0, behavior: 'instant' });
    });
  }

  const pages = [<Situation key="como" chapter={chapter} onChapter={turn} />, <BigFive key="pilares" />, <Jung key="jung" />, <Activities key="actividades" />];
  return <Room steady {...(subjects[active].scene ?? chapters[chapter])} bar={<>
    <Link href="/" aria-label="Volver a la portada"><ArrowLeft size={20} aria-hidden="true" /></Link>
    <nav ref={tabs} aria-label="Temas de la guía" className={styles.tabs}>{subjects.map(({ id, label }, i) =>
      <a key={id} href={`#${id}`} aria-current={active === i ? 'location' : undefined}>{label}</a>)}</nav>
  </>} foot={<>
    <span>Los ejemplos son ficticios y no se guardan.</span>
    <Link href="/register">Crear mi cuenta</Link>
  </>}>
    <h1 className="sr-only">Guía de Umbra</h1>
    <div ref={root} className={styles.guide}>{pages.map((page, i) => {
      const next = subjects[i + 1];
      const hidden = current !== null && current !== i;
      return <section key={subjects[i].id} id={subjects[i].id} data-guide-page="" hidden={hidden} aria-labelledby={`${subjects[i].id}-title`}>
        {page}
        {(i > 0 || chapter === chapters.length - 1 || current === null) && <div className={styles.turn}>
          {i === 0 && current !== null && <button type="button" className="quiet-act" onClick={() => turn(chapter - 1)}><ArrowLeft size={20} aria-hidden="true" /> Anterior</button>}
          {next ? <a className="act" href={`#${next.id}`}>{next.label} <ArrowRight size={20} aria-hidden="true" /></a>
            : <Link className="act" href="/recorrido">Probar la entrevista <ArrowRight size={20} aria-hidden="true" /></Link>}
        </div>}
      </section>;
    })}</div>
  </Room>;
}
