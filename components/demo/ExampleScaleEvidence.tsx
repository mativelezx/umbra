import { aspectNames } from '@/lib/assessment/answer-highlights';
import { BFI2S_CHOICES, BFI2S_DOMAINS, BFI2S_ITEMS, bfi2sContributions } from '@/lib/assessment/bfi2s';
import { sampleReport } from '@/lib/demo/interior';
import styles from './Example.module.css';

/** Only the authored case has its 30 answers here. The real chat receives
 * the five means, and must not claim to have used each individual answer. */
export function ExampleScaleEvidence() {
  return <details className={styles.choices}>
    <summary>Ver las frases que respondió Ana</summary>
    {BFI2S_DOMAINS.map(({ key }) => <details key={key}>
      <summary>{aspectNames[key]}</summary>
      {bfi2sContributions(sampleReport.answers,key).map(({number,response}) => <p key={number}>
        {number}. {BFI2S_ITEMS[number-1]}<br /><strong>{BFI2S_CHOICES[response-1]}</strong>
      </p>)}
    </details>)}
  </details>;
}
