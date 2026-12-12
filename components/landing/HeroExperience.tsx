'use client';

import { useEffect, useId, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { Pause, Play } from '@phosphor-icons/react';
import { StoryScene } from './StoryScene';
import styles from './Landing.module.css';

const tabs = ['Preguntas', 'Lectura', 'Actividades'] as const;

export function HeroExperience() {
  const id = useId();
  const [selected, setSelected] = useState(0);
  const [paused, setPaused] = useState(false);
  const [inView, setInView] = useState(false);
  const [pageVisible, setPageVisible] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(true);
  const regionRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updatePreference = () => setReducedMotion(preference.matches);
    const updateVisibility = () => setPageVisible(document.visibilityState === 'visible');
    updatePreference();
    updateVisibility();
    preference.addEventListener('change', updatePreference);
    document.addEventListener('visibilitychange', updateVisibility);
    // Without visibility observation the field stays still; the example still works.
    const observer = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0 },
    );
    if (regionRef.current) observer?.observe(regionRef.current);
    return () => {
      observer?.disconnect();
      preference.removeEventListener('change', updatePreference);
      document.removeEventListener('visibilitychange', updateVisibility);
    };
  }, []);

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

  const motion = reducedMotion ? 'reduced' : !paused && inView && pageVisible ? 'running' : 'paused';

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
      const progress = Math.min(1, Math.max(0, window.scrollY / window.innerHeight));
      region.style.setProperty('--paper-yaw', dx * 8 + 'deg');
      region.style.setProperty('--paper-pitch', -dy * 6 + 'deg');
      region.style.setProperty('--paper-lift', progress * 44 + 'px');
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
    window.addEventListener('scroll', queue, { passive: true });
    queue();
    return () => {
      cancelAnimationFrame(frame);
      opening.removeEventListener('pointermove', point);
      opening.removeEventListener('pointerleave', reset);
      window.removeEventListener('scroll', queue);
    };
  }, [motion]);

  return (
    <div ref={regionRef} role="region" aria-label="Vista de ejemplo de Umbra" className={styles.experience} data-motion={motion}>
      <div className={styles.bookGesture}
        onPointerDown={event => {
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
            setSelected(index => (index + (dx < 0 ? 1 : -1) + tabs.length) % tabs.length);
          }
        }}>
        <StoryScene selected={selected} />
      </div>
      <div className={styles.example}>
        <div role="tablist" aria-label="Explorar el recorrido" className={styles.tabs}>
          {tabs.map((label, index) => (
            <button
              key={label}
              ref={(element) => { tabRefs.current[index] = element; }}
              type="button"
              role="tab"
              id={`${id}-tab-${index}`}
              aria-controls={`${id}-panel-${index}`}
              aria-selected={selected === index}
              tabIndex={selected === index ? 0 : -1}
              onClick={() => setSelected(index)}
              onKeyDown={(event) => handleKeyDown(event, index)}
            >{label}</button>
          ))}
        </div>

        {[
          ['Pregunta de ejemplo', '¿Qué decisión venís postergando? ¿Qué te cuesta de dar ese paso?'],
          ['Interpretación de ejemplo', 'Quizás esperás tener todas las respuestas. ¿Qué podrías probar mientras tanto?'],
          ['Actividad de ejemplo', 'Probá un paso pequeño. Anotá qué depende de vos y elegí por dónde empezar.'],
        ].map(([label, sample], index) => (
          <div key={label} role="tabpanel" id={`${id}-panel-${index}`} aria-labelledby={`${id}-tab-${index}`} tabIndex={0} hidden={selected !== index} className={styles.examplePanel}>
            <div><p className={styles.sampleNote}>{label}</p><p className={styles.sampleQuestion}>{sample}</p></div>
          </div>
        ))}
      </div>
      <button type="button" className={styles.motionControl} aria-label={reducedMotion ? 'Movimiento reducido' : paused ? 'Reanudar movimiento' : 'Pausar movimiento'} disabled={reducedMotion} aria-pressed={paused} onClick={() => setPaused((value) => !value)}>
        {paused || reducedMotion ? <Play size={14} weight="fill" aria-hidden="true" /> : <Pause size={14} weight="fill" aria-hidden="true" />}

      </button>
    </div>
  );
}
