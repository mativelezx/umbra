'use client';

import { useId, useRef, useState } from 'react';
import { ArrowLeft, ArrowUpRight, CaretDown, Function as Formula, Quotes, X } from '@phosphor-icons/react';
import { BFI2S_CHOICES, BFI2S_ITEMS, bfi2sContributions, bfi2sPoints, BFI2S_DOMAINS, BFI2S_SOURCE } from '@/lib/assessment/bfi2s';
import { answerHighlights, aspectNames } from '@/lib/assessment/answer-highlights';
import { useMotionPaused } from '@/components/motion/AmbientMotion';
import { DetailRail } from '@/components/layout/DetailRail';
import { ScaleExplanation } from './ScaleExplanation';
import { AspectIllustration } from './AspectIllustration';
import type { BigFiveDimension } from '@/types';
import { meanResult } from './meanText';
import styles from './Scores.module.css';

export function ResponseGroup({ domain, answers }: { domain: BigFiveDimension; answers: readonly number[] }) {
  const { label, description, question } = BFI2S_DOMAINS.find(item => item.key === domain)!;
  const entries = bfi2sContributions(answers, domain);
  const points = bfi2sPoints(answers, domain);
  const highlights = answerHighlights(answers, domain);
  const [technical, setTechnical] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const explanation = 'Cómo se calculó ' + label.toLocaleLowerCase('es');
  const id = useId();
  const summary = useRef<HTMLElement>(null);
  const toggleMath = useRef<HTMLButtonElement>(null);
  const pause = useMotionPaused();
  const selectedEntry = entries.find(entry => entry.number === selected);
  const example = selectedEntry?.inverted ? selectedEntry : entries.find(entry => entry.inverted);

  return <details className={styles.row} name="result-domain" data-aspect={domain}
    onToggle={event => {
      const open = event.currentTarget.open;
      if (!open) { setTechnical(false); setSelected(null); }
      // Keep the same topic under the reader's eyes when the grid folds.
      const element = summary.current;
      if (element && !element.closest('[hidden]')) {
        const animate = !pause && window.matchMedia?.('(prefers-reduced-motion: no-preference)').matches;
        if (element.closest('.sheet-body') && window.innerWidth >= 1024) {
          if (window.scrollY) window.scrollTo({ top: 0, behavior: animate ? 'smooth' : 'instant' });
        } else element.scrollIntoView?.({ block: open ? 'start' : 'nearest', behavior: animate ? 'smooth' : 'instant' });
      }
    }}>
    <summary ref={summary} title={explanation}>
      <AspectIllustration domain={domain} />
      <span className={styles.title}>
        <span className={styles.back}><ArrowLeft size={15} aria-hidden="true" /> Volver a los cinco aspectos</span>
        <span className={styles.name}>{aspectNames[domain]}</span>
        <span className={styles.highlight}>{highlights.text}</span>
      </span>
      <span className={styles.open} aria-hidden="true"><ArrowUpRight size={17} /></span>
    </summary>
    <div className={styles.calculation}>
      <div className={styles.intro}>
        <h3>{label}</h3>
        <p>{description}</p>
      </div>
      <div className={styles.calculationHeader}>
        <span>Tus seis respuestas</span>
        <button type="button" ref={toggleMath} aria-expanded={technical} aria-controls={technical ? id : undefined} onClick={() => setTechnical(!technical)}>
          {technical ? <><X size={16} aria-hidden="true" /> Ocultar cálculo</> : <><Formula size={17} aria-hidden="true" /> Ver el cálculo</>}
        </button>
      </div>
      {technical && <DetailRail id={id} title="Cálculo del cuestionario" close={() => {
        setTechnical(false);
        toggleMath.current?.focus({ preventScroll: true });
      }}>
        <div className={styles.formula}>
        <h4>{explanation}</h4>
        <p>Las frases directas aportan lo que marcaste. Para las inversas, la clave del BFI-2-S indica restar tu respuesta de 6. Así todos los aportes se leen en la misma dirección.</p>
        <p className={styles.sum}>{entries.map(entry => entry.contribution).join(' + ')} = {points}<br />
          {points} puntos ÷ {entries.length} {meanResult(points, entries.length)}</p>
        <p>El promedio va de 1 a 5 y se redondea a dos decimales. Resume tus seis respuestas sin compararte con otras personas.</p>
        {example && <ScaleExplanation entry={example} />}
        <a href={BFI2S_SOURCE} target="_blank" rel="noreferrer">Ver la clave original en la página 3 del PDF</a>
        </div>
      </DetailRail>}
      {highlights.items.length > 0 && <div className={styles.guide}>
        <Quotes size={17} weight="fill" aria-hidden="true" />
        <span>{highlights.items.length === 2 ? 'El resumen usa las frases ' + highlights.items.join(' y ') + '.' : 'El resumen usa la frase ' + highlights.items[0] + '.'} Tocá una para ver cómo se lee.</span>
      </div>}
      <ol>{entries.map(({ number, response, inverted, contribution }) => {
        const active = selected === number;
        const used = highlights.items.includes(number);
        return <li key={number} data-used={used || undefined} data-item={number} data-value={contribution} data-selected={active || undefined}>
          <button type="button" aria-pressed={active} aria-controls={id + '-' + number}
            onClick={() => setSelected(active ? null : number)}>
            <span>{number}. {BFI2S_ITEMS[number - 1]}
              <small>{technical ? 'Marcaste ' + response + ' · ' : ''}{BFI2S_CHOICES[response - 1]}
                {used && <Quotes size={14} weight="fill" aria-label="En el resumen" />}</small>
            </span>
            {technical && <span>{inverted ? `6 − ${response} = ${contribution} (invertido)` : `${response} (directo)`}</span>}
            <CaretDown size={16} aria-hidden="true" />
          </button>
          <div id={id + '-' + number} hidden={!active} className={styles.itemNote}>
            {inverted ? 'La frase expresa el sentido opuesto de este aspecto. ' : 'Esta frase va en el mismo sentido que el aspecto. '}
            {response === 3 ? 'Elegiste el punto medio y ese valor se conserva.' :
              inverted ? 'Cuanto más de acuerdo estés, menos aporta al promedio.' : 'Cuanto más de acuerdo estés, más aporta al promedio.'}
          </div>
        </li>;
      })}</ol>
      <div className={styles.prompt}><span>Para pensarlo</span><p>{question}</p></div>
      <button type="button" className={styles.return} onClick={() => {
        summary.current?.click();
        summary.current?.focus({ preventScroll: true });
      }}><ArrowLeft size={16} aria-hidden="true" /> Volver a los cinco aspectos</button>
    </div>
  </details>;
}
