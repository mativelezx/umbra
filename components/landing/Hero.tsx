'use client';

import { useEffect, useRef, useState, type PointerEvent } from 'react';
import Link from 'next/link';
import { ArrowRight, ArrowUp, ChatText } from '@phosphor-icons/react';
import { TopicIcon } from '@/components/portrait/TopicIcon';
import { Lamp } from '@/components/ui/Lamp';
import styles from './Landing.module.css';

/** The product in one gesture. With the interview on, a single light falls on
 * the person and their history appears as a shadow. Without it the light is
 * flat, so there is no shadow to work with. Nothing here calls a model. */
export function Hero() {
  const [history, setHistory] = useState(true);
  const [moving, setMoving] = useState(false);
  const [touched, setTouched] = useState(false);
  const section = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!moving) return;
    const timer = window.setTimeout(() => setMoving(false), 1000);
    return () => window.clearTimeout(timer);
  }, [moving, history]);

  function change() {
    setMoving(window.matchMedia?.('(prefers-reduced-motion: no-preference)').matches ?? false);
    setTouched(true);
    setHistory(value => !value);
  }

  // The shadow leans away from the pointer, as if it carried the light.
  function lean(event: PointerEvent<HTMLElement>) {
    if (event.pointerType !== 'mouse') return;
    const node = section.current;
    if (!node) return;
    const box = node.getBoundingClientRect();
    node.style.setProperty('--lean-x', ((event.clientX - box.left) / box.width - .5).toFixed(3));
    node.style.setProperty('--lean-y', ((event.clientY - box.top) / box.height - .5).toFixed(3));
  }

  return <section ref={section} className={styles.hero} data-history={history} data-moving={moving || undefined}
    aria-labelledby="landing-title" onPointerMove={lean}>
    <Lamp figure="history" priority>
      <b className={styles.trace}><TopicIcon index={2} />Identidad</b>
      <b className={styles.trace}><TopicIcon index={7} />Cambios</b>
    </Lamp>

    <div className={styles.heroCopy}>
      <h1 id="landing-title" className="sr-only">La misma pregunta, con o sin tu historia.</h1>
      <div className={styles.title}>
        <span aria-hidden="true">La misma pregunta,</span>
        <span>
          <button type="button" role="switch" aria-checked={history} aria-label="Usar tu historia" className={styles.switch} onClick={change}>
            <span aria-hidden="true" data-on={history}><i>con</i><i>sin</i></span>
          </button>
          <span aria-hidden="true"> tu historia.</span>
        </span>
      </div>
      <p className={styles.nudge} data-done={touched || undefined}><ArrowUp size={18} weight="bold" aria-hidden="true" />
        Tocá el interruptor y mirá qué cambia.</p>

      <div className={styles.dialogue} role="region" aria-label="Ejemplo con y sin tu historia">
        <p className={styles.question}>Quiero retomar el dibujo este sábado. ¿Por dónde empiezo?</p>
        <div className={styles.reply} aria-live="polite">
          {history ? <div key="history">
            <p>Ya tenés día y compañía: el sábado dibujás fachadas con tu amiga. Antes de salir, elegí un dibujo del cuaderno para mostrarle.</p>
            <p className={styles.source}><span>De dónde salió:</span> <b><TopicIcon index={2} size={15} />Identidad<span className="sr-only">: «me cuesta mostrárselo a alguien»</span></b> <b><TopicIcon index={7} size={15} />Cambios<span className="sr-only">: «le propuse a una amiga salir el sábado»</span></b></p>
          </div> : <div key="message">
            <p>Elegí algo que tengas cerca, poné diez minutos y dibujalo sin corregir. El sábado repetís con otro objeto.</p>
            <p className={styles.source}><ChatText size={16} aria-hidden="true" /> Usó solo tu mensaje</p>
          </div>}
        </div>
      </div>

      <div className={styles.heroActions}>
        <Link href="/interior" prefetch={false} className={styles.primary}>Recorrer el ejemplo de Ana <ArrowRight size={20} aria-hidden="true" /></Link>
        <Link href="/cuestionario" className={styles.quiet}>Probar sin cuenta</Link>
      </div>
      <p className={styles.heroLimit}>Desde los 18 años. La IA puede equivocarse. No es terapia ni da diagnósticos. Ana y sus respuestas son ficticias.</p>
    </div>
  </section>;
}
