import { Quotes } from '@phosphor-icons/react/dist/ssr';
import { TopicIcon } from '@/components/portrait/TopicIcon';
import { bfi2sContributions, bfi2sPoints } from '@/lib/assessment/bfi2s';
import { DotScale } from '@/components/assessment/DotScale';
import { meanResult } from '@/components/assessment/meanText';
import ana from '@/lib/demo/ana.json';
import { Seen } from './Seen';
import styles from './Landing.module.css';

const domain = 'conscientiousness';
const items = bfi2sContributions(ana.answers, domain);
const points = bfi2sPoints(ana.answers, domain);

/** Distance from the person's own words, drawn as sharpness. The samples are
 * the ones a visitor finds, word for word, inside the example account. */
export function Levels() {
  return <section className={styles.levels} id="de-donde-sale" aria-labelledby="levels-title">
    <div className={styles.levelsHead}>
      <h2 id="levels-title"><b>Nítido</b> lo que dijiste. <span className={styles.soft}><b>Borroso</b></span> lo que se supone.</h2>
      <p>En Umbra conviven tus palabras, una cuenta y lo que propone una IA. Para que no se confundan, cada cosa se ve distinta.</p>
    </div>
    <ol className={styles.levelList}>
      <Seen as="li" className={styles.level}>
        <i className={styles.dot} data-blur="0" aria-hidden="true" />
        <div><h3>Lo dijiste vos</h3><p>Aparece como lo escribiste. Lo podés abrir desde cualquier respuesta.</p></div>
        <figure className={styles.own}>
          <figcaption><TopicIcon index={7} size={17} /> Ana, sobre los cambios</figcaption>
          <blockquote>{ana.eighth.slice(0, ana.eighth.indexOf('.') + 1)}</blockquote>
        </figure>
      </Seen>
      <Seen as="li" className={styles.level}>
        <i className={styles.dot} data-blur="1" aria-hidden="true" />
        <div><h3>Lo da una cuenta</h3><p>Seis respuestas tuyas y una división. Sin IA. Podés ver la suma.</p></div>
        <figure className={styles.sum}>
          <figcaption>Hábitos y tareas</figcaption>
          <DotScale values={items.map(item => item.contribution)} className={styles.scale} />
          <p>{items.map(item => item.contribution).join(' + ')} = {points}<br /><strong>{points} ÷ 6 {meanResult(points, 6)}</strong></p>
        </figure>
      </Seen>
      <Seen as="li" className={styles.level}>
        <i className={styles.dot} data-blur="2" aria-hidden="true" />
        <div><h3>Lo propone la IA</h3><p>Es una idea para pensar, no un dato. Si no te representa, la sacás.</p></div>
        <figure className={styles.guess}>
          <Quotes size={22} weight="fill" aria-hidden="true" />
          <blockquote>El dibujo ya podría ser tu forma de crear, aunque todavía no lo nombrés así.</blockquote>
        </figure>
      </Seen>
      <Seen as="li" className={styles.level}>
        <i className={styles.dot} data-blur="3" aria-hidden="true" />
        <div><h3>No tiene respaldo</h3><p>Hay un modelo experimental que intenta estimar rasgos desde tus textos. No pasó el control en español, así que no te mostramos su número.</p></div>
        <figure className={styles.none}>
          <span aria-hidden="true">?,??</span>
          <figcaption>Sin respaldo, sin cifra.</figcaption>
        </figure>
      </Seen>
    </ol>
  </section>;
}
