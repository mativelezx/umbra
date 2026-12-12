import type { BigFiveDimension } from '@/types';
import { BFI2S_DOMAINS, bfi2sContributions, bfi2sPoints } from '@/lib/assessment/bfi2s';
import { formatMean } from './meanText';
import styles from './ResponsePlot.module.css';

const anchors = [1, 2, 3, 4, 5];
const position = (value: number) => ((value - 1) * 25) + '%';

/** A stacked dot plot of the six keyed item responses, always on the same
 * 1–5 axis. Vertical position separates ties, never orders or grades people. */
export function ResponsePlot({ answers, domain, selected, print = false }: {
  answers: readonly number[];
  domain: BigFiveDimension;
  print?: boolean;
  selected?: number | null;
}) {
  const items = bfi2sContributions(answers, domain);
  const average = bfi2sPoints(answers, domain) / items.length;
  const name = BFI2S_DOMAINS.find(d => d.key === domain)?.label;
  const values = items.map(item => item.contribution);
  const counts = anchors.map(anchor => values.filter(value => value === anchor).length);
  return <span className={styles.plot} data-response-plot={domain} data-print={print || undefined}
    role="img" aria-label={name + '. Puntos en cada posición, de menor a mayor presencia: ' + counts.join(', ') + '. El rombo marca el promedio de ' + formatMean(average) + ' en la escala de 1 a 5. Ningún extremo es mejor.'}>
    {anchors.map(anchor => <span key={anchor} className={styles.position} style={{ left:position(anchor) }} aria-hidden="true">
      {items.filter(item => item.contribution === anchor).map(item =>
        <span key={item.number} className={styles.dot} data-item={item.number} data-value={anchor} data-selected={selected === item.number || undefined} />)}
    </span>)}
    <span className={styles.marker} aria-hidden="true" style={{ left:position(average) }}>
      <svg width="12" height="12" viewBox="0 0 12 12"><path d="M6 1 11 6 6 11 1 6Z" fill="white" stroke="#131313" strokeWidth="1.65" /></svg>
    </span>
  </span>;
}

export function PlotKey() {
  return <span className={styles.key}>
    <span><i aria-hidden="true" />Una respuesta</span>
    <span><svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
      <path d="M6 1 11 6 6 11 1 6Z" fill="white" stroke="#131313" strokeWidth="1.65" /></svg>Promedio</span>
  </span>;
}
