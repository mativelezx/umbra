'use client';

import { useEffect, useId, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Pause, Play } from '@phosphor-icons/react';
import { useAmbientMotion } from '@/components/motion/AmbientMotion';
import { StoryScene } from './StoryScene';
import styles from './Landing.module.css';

const tabs = ['Preguntas', 'Lectura', 'Actividades'] as const;

export function HeroExperience({ children }: { children?: ReactNode }) {
  const id = useId();
  const [selected, setSelected] = useState(0);
  const { ref: regionRef, paused, setPaused, reduced: reducedMotion, motion } = useAmbientMotion();
  const drag = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next = index;
    if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
    else if (event.key === 'ArrowLeft') next = (index + tabs.length - 1) % tabs.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = tabs.length - 1;
    else return;
    event.preventDefault();
    setSelected(next);
    tabRefs.current[next]?.focus();
  }

  useEffect(() => {
    const region = regionRef.current;
    if (!region || motion !== 'running') return;
    const opening = region.closest('section') ?? region;
    let frame = 0;
    let dx = 0;
    let dy = 0;
    function draw() {
      frame = 0;
      if (!region) return;
      region.style.setProperty('--sky-x', dx * 28 + 'px');
      region.style.setProperty('--sky-y', dy * 22 + 'px');
    }
    const queue = () => { if (!frame) frame = requestAnimationFrame(draw); };
    const point = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      dx = event.clientX / window.innerWidth - .5;
      dy = event.clientY / window.innerHeight - .5;
      queue();
    };
    const reset = () => { dx = dy = 0; queue(); };
    opening.addEventListener('pointermove', point);
    opening.addEventListener('pointerleave', reset);
    queue();
    return () => {
      cancelAnimationFrame(frame);
      opening.removeEventListener('pointermove', point);
      opening.removeEventListener('pointerleave', reset);
    };
  }, [motion, regionRef]);

  function turn(step: number) {
    setSelected(index => (index + step + tabs.length) % tabs.length);
  }

  return (
    <div ref={regionRef} role="region" aria-label="Vista de ejemplo de Umbra" className={styles.experience} data-motion={motion}>
      {children}
      <div className={styles.illustration}>
        <button type="button" className={styles.bookGesture} aria-label="Pasar a la próxima ilustración"
          onClick={event => {
            if (!swiped.current || event.detail === 0) turn(1);
            swiped.current = false;
          }}
          onPointerDown={event => {
            swiped.current = false;
            if (!event.isPrimary || event.button !== 0) { drag.current = null; return; }
            drag.current = { x: event.clientX, y: event.clientY };
            event.currentTarget.setPointerCapture?.(event.pointerId);
          }}
          onPointerCancel={() => { drag.current = null; }}
          onPointerUp={event => {
            if (!drag.current) return;
            const dx = event.clientX - drag.current.x;
            const dy = event.clientY - drag.current.y;
            drag.current = null;
            if (Math.abs(dx) > Math.max(42, Math.abs(dy) * 1.5)) {
              swiped.current = true;
              turn(dx < 0 ? 1 : -1);
            }
          }}>
          <StoryScene selected={selected} motion={motion} />
        </button>
      </div>
      <div className={styles.example}>
        <div role="tablist" aria-label="Explorar el recorrido" className={styles.tabs}>
          {tabs.map((label, index) => (
            <button
              key={label}
              ref={(element) => { tabRefs.current[index] = element; }}
              type="button" role="tab"
              id={`${id}-tab-${index}`}
              aria-controls={`${id}-panel-${index}`}
              aria-selected={selected === index} tabIndex={selected === index ? 0 : -1}
              onClick={() => setSelected(index)}
              onKeyDown={event => handleKeyDown(event, index)}
            ><span aria-hidden="true">0{index + 1}</span>{label}</button>
          ))}
        </div>
        <div aria-live="polite" aria-atomic="true" className={styles.samples}>
          {[
            ['Pregunta de ejemplo', '¿Qué te gustaría entender mejor? Pensá en la última vez que te pasó.'],
            ['Interpretación de ejemplo', 'Quizá influye el contexto. ¿En qué situación harías algo distinto?'],
            ['Actividad de ejemplo', 'Probá un paso pequeño. Compará dos momentos y anotá qué cambió.'],
          ].map(([label, sample], index) => (
            <div key={label} role="tabpanel" id={`${id}-panel-${index}`} aria-labelledby={`${id}-tab-${index}`} tabIndex={0} hidden={selected !== index} className={styles.examplePanel}>
              <p className={styles.sampleNote}>{label}</p><p className={styles.sampleQuestion}>{sample}</p>
            </div>
          ))}
        </div>
        <div className={styles.folioTools}>
          <button type="button" aria-label="Ejemplo anterior" onClick={() => turn(-1)}><ArrowLeft size={21} aria-hidden="true" /></button>
          <button type="button" aria-label="Ejemplo siguiente" onClick={() => turn(1)}><ArrowRight size={21} aria-hidden="true" /></button>
          <button type="button" className={styles.motionControl} aria-label={reducedMotion ? 'Movimiento reducido' : paused ? 'Reanudar movimiento' : 'Pausar movimiento'} disabled={reducedMotion} aria-pressed={paused} onClick={() => setPaused(value => !value)}>
            {paused || reducedMotion ? <Play size={15} weight="fill" aria-hidden="true" /> : <Pause size={15} weight="fill" aria-hidden="true" />}
          </button>
        </div>
      </div>
    </div>
  );
}
