'use client';

import { Children, useEffect, useRef, useState, type ReactNode } from 'react';
import { GuidePage } from '@/components/education/GuidePage';
import { InkPrint } from '@/components/motion/InkPrint';
import Link from 'next/link';
import { ArrowDown, ArrowRight, ArrowUp, CaretDown } from '@phosphor-icons/react';
import { Brand } from '@/components/layout/Brand';
import styles from './Education.module.css';

const subjects = [
  ['como', 'Cómo funciona', 'libro'],
  ['pilares', 'El cuestionario', 'lechuza'],
  ['jung', 'Las ideas de Jung', 'libro'],
  ['actividades', 'Las actividades', 'salto'],
  ['preguntas', 'Preguntas frecuentes', 'lechuza'],
] as const;

/** Ordinary fragment links work in the original, unenhanced document. Once
 * mounted we keep a single subject open and support history and shared URLs. */
export function FieldGuide({ children }: { children: ReactNode }) {
  const [examplePage, changeExamplePage] = useState(0);
  const art = ['encuentro','lechuza','laguna','salto'] as const;
  const [current, setCurrent] = useState<number | null>(null);
  const guide = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let frame = 0;
    function visit() {
      const index = subjects.findIndex(([id]) => id === window.location.hash.slice(1));
      setCurrent(index < 0 ? 0 : index);
      cancelAnimationFrame(frame);
      if (index >= 0) frame = requestAnimationFrame(() => {
        guide.current?.scrollIntoView?.({ block: 'start' });
        guide.current?.querySelector<HTMLElement>('[data-guide-page]:not([hidden]) h2')?.focus({ preventScroll: true });
      });
      else if (window.location.hash === '#portada') window.scrollTo({ top:0, behavior:'instant' });
    }
    visit();
    window.addEventListener('hashchange', visit);
    return () => { window.removeEventListener('hashchange', visit); cancelAnimationFrame(frame); };
  }, []);

  const active = current ?? 0;
  const next = subjects[active + 1];
  return (
    <div className={styles.guide} ref={guide}>
      <aside className={styles.index} aria-label="Índice de la guía">
        <div className={styles.masthead}>
          <Brand href="#portada" />
          <a href="#portada" aria-label="Volver a la portada"><ArrowUp size={22} aria-hidden="true" /></a>
        </div>
        <InkPrint art={active === 0 ? art[examplePage] : subjects[active][2]} className={styles.plate} />
        <nav aria-label="Temas de la guía">
          {subjects.map(([id, label], index) => (
            <a key={id} href={`#${id}`} aria-current={active === index ? 'location' : undefined}>
              <span aria-hidden="true">0{index + 1}</span>{label}<ArrowRight size={20} aria-hidden="true" />
            </a>
          ))}
        </nav>
        <label className={styles.picker}>
          <span>0{active + 1} / 05</span>
          <select aria-label="Tema de la guía" value={subjects[active][0]} onChange={event => { window.location.hash = event.target.value; }}>
            {subjects.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
          <CaretDown size={16} aria-hidden="true" />
        </label>
      </aside>
      <div className={styles.pages}>
        {Children.map(children, (child, index) => (
          <div data-guide-page="" key={subjects[index][0]} hidden={current !== null && current !== index}>
            <GuidePage.Provider value={changeExamplePage}>{child}</GuidePage.Provider>
          </div>
        ))}
        <div className={styles.next}>
          {next ? <a href={`#${next[0]}`}>{next[1]}<ArrowDown size={19} aria-hidden="true" /></a> : <a href="#portada">Volver al inicio<ArrowUp size={19} aria-hidden="true" /></a>}
          <Link href="/register" className={styles.action}>Crear mi cuenta<ArrowRight size={19} aria-hidden="true" /></Link>
        </div>
      </div>
    </div>
  );
}
