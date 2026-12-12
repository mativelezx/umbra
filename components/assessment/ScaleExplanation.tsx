import { CaretDown } from '@phosphor-icons/react';
import { BFI2S_CHOICES, BFI2S_ITEMS, type bfi2sContributions } from '@/lib/assessment/bfi2s';
import styles from './ScaleExplanation.module.css';

const axis = BFI2S_CHOICES.map((_, i) => i + 1);
const center = (value: number) => (value - .5) * 100 / axis.length + '%';

/** Show one of the actual reversed entries, using the contribution from
 * the scoring key. The diagram never changes the recorded answer. */
export function ScaleExplanation({ entry }: {
  entry: ReturnType<typeof bfi2sContributions>[number];
}) {
  if (!entry.inverted) return null;
  const { number, response, contribution } = entry;
  return <details className={styles.explanation} data-scale-explanation="">
    <summary>¿Por qué aparece dos veces el 6?<CaretDown aria-hidden="true" size={16} /></summary>
    <p><strong>Para invertir una frase.</strong> En una escala de 1 a 5, los extremos suman 6. Al restar de 6 se intercambian el 1 y el 5, el 2 y el 4. El 3 queda en el centro.</p>
    <div className={styles.example}>
      <span>Frase {number} · «{BFI2S_ITEMS[number - 1]}»</span>
      <div className={styles.key} aria-hidden="true">
        <span>Elección</span><div>{axis.map(n => <span data-active={n === response || undefined} key={n}>{n}</span>)}</div>
        <svg width="100%" height="30">
          <line key={response} x1={center(response)} y1="0" x2={center(contribution)} y2="30" stroke="currentColor" strokeWidth="1.4" />
        </svg>
        <span>Aporte</span><div>{axis.map(n => <span data-active={n === contribution || undefined} key={n}>{n}</span>)}</div>
      </div>
      <span aria-live="polite" aria-atomic="true">{BFI2S_CHOICES[response - 1]} ({response}). La frase aporta {contribution} porque <span>6 − {response} = {contribution}.</span></span>
    </div>
    <p><strong>Para obtener el promedio.</strong> Se divide la suma por 6 porque este aspecto reúne seis frases. El rombo marca ese promedio.</p>
  </details>;
}
