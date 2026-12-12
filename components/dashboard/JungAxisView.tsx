import { Eye, Lightbulb, Scales, Heart } from '@phosphor-icons/react/dist/ssr';
import { ExplainedText } from '@/components/ui/ExplainedText';
import { GLOSSARY } from '@/lib/knowledge/glossary';
import styles from './DashboardExperience.module.css';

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
    <p>Para Jung, una misma situación se puede pensar desde distintas funciones. Elegí una pregunta para ver dos maneras de explorarla. Los ejemplos son generales.</p>
    {viewpoints.map(({ title, question, codes, icon: Icon }) => <details name="viewpoints" key={title}>
      <summary><Icon size={23} aria-hidden="true" /><span><strong>{title}</strong>{question}</span></summary>
      <dl>{codes.map(code => <div key={code}>
        <dt>{GLOSSARY[code].name} · <ExplainedText text={code} /></dt>
        <dd>{GLOSSARY[code].meaning} <span>Un ejemplo sería {GLOSSARY[code].example.charAt(0).toLowerCase() + GLOSSARY[code].example.slice(1)}</span></dd>
      </div>)}</dl>
    </details>)}
    <p>Las letras e / i distinguen la atención al entorno y a la experiencia interna. Estas preguntas no miden capacidades ni salen de tu promedio.</p>
  </div>;
}
