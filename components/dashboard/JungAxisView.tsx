import { Eye, Lightbulb, Scales, Heart } from '@phosphor-icons/react/dist/ssr';
import { ExplainedText } from '@/components/ui/ExplainedText';
import { GLOSSARY } from '@/lib/knowledge/glossary';
import styles from './Profile.module.css';

const viewpoints = [
  { title: 'Sensación', question: '¿Qué viste o escuchaste?', icon: Eye, codes: ['Se','Si'] },
  { title: 'Intuición', question: '¿Qué posibilidades imaginaste?', icon: Lightbulb, codes: ['Ne','Ni'] },
  { title: 'Pensamiento', question: '¿Qué razones tuviste en cuenta?', icon: Scales, codes: ['Te','Ti'] },
  { title: 'Sentimiento', question: '¿Qué era importante para vos y para el grupo?', icon: Heart, codes: ['Fe','Fi'] },
] as const;

/** Equal presentation avoids suggesting the internal weights are test scores
 * or percentages that add to a whole. */
export function JungAxisView() {
  return <div className={styles.viewpoints}>
    <p>Para Jung, una misma situación se puede pensar de varias maneras. Abrí una pregunta y mirá dos formas de responderla. Los ejemplos son generales.</p>
    <div>{viewpoints.map(({ title, question, codes, icon: Icon }) => <details name="viewpoints" key={title}>
      <summary><Icon size={26} aria-hidden="true" /><span><b>{question}</b>{title}</span></summary>
      <dl>{codes.map(code => <div key={code}>
        <dt>{GLOSSARY[code].name} · <ExplainedText text={code} /></dt>
        <dd>{GLOSSARY[code].meaning} <span>Un ejemplo sería {GLOSSARY[code].example.charAt(0).toLowerCase() + GLOSSARY[code].example.slice(1)}</span></dd>
      </div>)}</dl>
    </details>)}</div>
    <p>Al abrir cada una vas a ver dos letras. La que termina en e mira hacia afuera; la que termina en i, hacia adentro. No miden capacidades ni salen de tu promedio.</p>
  </div>;
}
