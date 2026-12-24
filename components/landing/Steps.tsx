'use client';

import { useState } from 'react';
import { Check, Eye, X } from '@phosphor-icons/react';
import { TopicIcon } from '@/components/portrait/TopicIcon';
import { portraitTopics } from '@/lib/onboarding/portrait';
import styles from './Landing.module.css';

const answers = [
  { key: 'useful', label: 'Me sirve', Icon: Check, result: 'El chat puede retomarla y ayudarte a probarla.' },
  { key: 'known', label: 'Ya lo sabía', Icon: Eye, result: 'El chat busca una excepción, algo que todavía puedas cambiar.' },
  { key: 'no', label: 'No me representa', Icon: X, result: 'La entrevista sale del chat y de las próximas propuestas.' },
] as const;

/** Three sheets that pile up while scrolling. Black ones are the person's
 * turn, the white one is Umbra's. `proposal` is the first activity of the
 * example account, as it is written there. */
export function Steps({ proposal }: { proposal: string }) {
  const [choice, setChoice] = useState<typeof answers[number]['key'] | null>(null);
  const chosen = answers.find(answer => answer.key === choice);
  return <section className={styles.steps} id="como" aria-labelledby="steps-title">
    <h2 id="steps-title"><b>Contás.</b> Umbra propone. <b>Decidís.</b></h2>
    <ol>
      <li className={styles.sheet} data-turn="person">
        <div><h3>Contás</h3><p>Una entrevista de ocho temas. En algunos escribís y en otros elegís.</p></div>
        <ul className={styles.topics} aria-label="Los ocho temas de la entrevista">
          {portraitTopics.map(({ title }, i) => <li key={title}><TopicIcon index={i} size={30} /><span>{title}</span></li>)}
        </ul>
      </li>
      <li className={styles.sheet} data-turn="umbra">
        <div><h3>Umbra propone</h3><p>Una idea, otra explicación posible y un paso para probar en tu día.</p></div>
        <div className={styles.proposal}>
          <p>Como contaste que te cuesta mostrar lo que dibujás:</p>
          <strong>{proposal}</strong>
          <p className={styles.source}><span>De dónde salió:</span> <b><TopicIcon index={2} size={15} />Identidad</b> <b><TopicIcon index={7} size={15} />Cambios</b></p>
        </div>
      </li>
      <li className={styles.sheet} data-turn="person">
        <div><h3>Decidís</h3><p>La última palabra es tuya. También podés descargar tus datos o borrar la cuenta.</p></div>
        <div className={styles.verdict}>
          <p id="verdict-label">¿Qué te parece la idea?</p>
          <div role="group" aria-labelledby="verdict-label">
            {answers.map(({ key, label, Icon }) => <button key={key} type="button" aria-pressed={choice === key} onClick={() => setChoice(choice === key ? null : key)}>
              <Icon size={19} weight="bold" aria-hidden="true" />{label}</button>)}
          </div>
          <p role="status">{chosen ? chosen.result : 'Tocá una y mirá qué cambia.'}</p>
        </div>
      </li>
    </ol>
  </section>;
}
