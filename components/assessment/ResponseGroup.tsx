'use client';

import { useId, useState } from 'react';
import { CaretDown, Function as Formula, X } from '@phosphor-icons/react';
import { BFI2S_CHOICES, BFI2S_ITEMS, bfi2sContributions, bfi2sPoints, BFI2S_DOMAINS, BFI2S_SOURCE } from '@/lib/assessment/bfi2s';
import { InkSeal } from '@/components/ui/InkSeal';
import { ResponsePlot } from './ResponsePlot';
import type { BigFiveDimension } from '@/types';
import styles from './Scores.module.css';

const seals = { openness: 'dawn', conscientiousness: 'peak', extraversion: 'flight', agreeableness: 'leaf', neuroticism: 'water' } as const;
const subjects = { openness: 'Curiosidad e ideas', conscientiousness: 'Organización y constancia', extraversion: 'Energía y vida social', agreeableness: 'Confianza y trato', neuroticism: 'Preocupación y cambios de ánimo' };
const scoreFormat = new Intl.NumberFormat('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function ResponseGroup({ domain, answers }: { domain: BigFiveDimension; answers: readonly number[] }) {
  const { label, description, question } = BFI2S_DOMAINS.find(item => item.key === domain)!;
  const entries = bfi2sContributions(answers, domain);
  const points = bfi2sPoints(answers, domain);
  const [technical, setTechnical] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const explanation = 'Cómo se calculó ' + label.toLocaleLowerCase('es');
  const id = useId();
  const selectedEntry = entries.find(entry => entry.number === selected);
  return <details className={styles.row} name="result-domain"
    onToggle={e => { if (!e.currentTarget.open) { setTechnical(false); setSelected(null); } }}>
    <summary title={explanation}>
      <InkSeal motif={seals[domain]} />
      <span>{label}<small>{subjects[domain]}</small></span>
      <ResponsePlot answers={answers} domain={domain} selected={selected} />
      <CaretDown size={16} aria-hidden="true" />
    </summary>
    <div className={styles.calculation}>
      <p>{description}</p>
      <h3>{question}</h3>
      <div className={styles.calculationHeader}>
        <span>Tus seis respuestas</span>
        <button type="button" aria-expanded={technical} aria-controls={id} onClick={() => setTechnical(!technical)}>
          {technical ? <><X size={17} aria-hidden="true" /> Ocultar cálculo</> : <><Formula size={18} aria-hidden="true" /> Ver el cálculo</>}
        </button>
      </div>
      <div id={id} hidden={!technical} className={styles.formula}>
        <h4>{explanation}</h4>
        <p>Las cinco posiciones del dibujo van de 1 a 5. Algunas frases expresan la tendencia contraria. Para ponerlas en la misma dirección, la clave del BFI-2-S indica restar la respuesta de 6.</p>
        <p>Si marcás 2 en una frase invertida, aporta 4 al promedio. El 3 queda igual.</p>
        <p className={styles.sum}>{entries.map(entry => entry.contribution).join(' + ')} = {points}<br />
          {points} puntos ÷ 6 = {scoreFormat.format(points / 6)} sobre 5</p>
        <p>Redondeamos a dos decimales. El resultado describe tus respuestas, sin compararte con otras personas.</p>
        <a href={BFI2S_SOURCE} target="_blank" rel="noreferrer">Consultar la clave original en la página 3 del PDF</a>
      </div>
      <p className={styles.guide} aria-live="polite">{selectedEntry
        ? 'Frase ' + selectedEntry.number + ' · ' + (selectedEntry.inverted ? 'La frase va en sentido contrario. ' : '') + 'Su punto está en la posición ' + selectedEntry.contribution + ' contando desde la izquierda.'
        : 'Tocá una frase para ubicar su punto en el dibujo. Las que van en sentido contrario cambian de lado.'}</p>
      <ol>{entries.map(({ number, response, inverted, contribution }) =>
        <li key={number}>
          <button type="button" aria-pressed={selected === number}
            onClick={() => setSelected(selected === number ? null : number)}>
            <span>{number}. {BFI2S_ITEMS[number - 1]}<small>{technical ? 'Marcaste ' + response + ' · ' : ''}{BFI2S_CHOICES[response - 1]}</small></span>
            {technical && <span>{inverted ? `6 − ${response} = ${contribution} (invertido)` : `${response} (directo)`}</span>}
          </button>
        </li>)}</ol>
    </div>
  </details>;
}
