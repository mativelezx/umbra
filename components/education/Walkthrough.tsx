'use client';

import { useContext, useId, useRef, useState } from 'react';
import { m } from 'framer-motion';
import { ArrowLeft, ArrowRight, ArrowCounterClockwise, CaretDown, Eye, Heart, Lightbulb, Scales } from '@phosphor-icons/react';
import { usePageTurn } from '@/components/motion/usePageTurn';
import { PrintSeal } from '@/components/ui/PrintSeal';
import { ScaleExplanation } from '@/components/assessment/ScaleExplanation';
import { answerHighlights } from '@/lib/assessment/answer-highlights';
import { AspectIllustration } from '@/components/assessment/AspectIllustration';
import { ArchetypePrint } from '@/components/dashboard/ArchetypePrint';
import { BFI2S_CHOICES, BFI2S_ITEMS, BFI2S_KEY, BFI2S_SOURCE, bfi2sContributions, bfi2sPoints } from '@/lib/assessment/bfi2s';
import { stories } from './stories';
import { GuidePage } from './GuidePage';
import { meanResult } from '@/components/assessment/meanText';
import styles from './Walkthrough.module.css';

const pages = [
  { name: 'Contar', title: '¿Qué me pasa?' },
  { name: 'Describirme', title: '¿Qué suelo hacer?' },
  { name: 'Explorar', title: '¿Qué otras explicaciones hay?' },
  { name: 'Elegir', title: '¿Qué quiero probar?' },
] as const;
const views = [
  ['Hechos', Eye, 'Sensación'], ['Ideas', Lightbulb, 'Intuición'],
  ['Razones', Scales, 'Pensamiento'], ['Valores', Heart, 'Sentimiento'],
] as const;
const figures = { 'El Explorador':'explorer', 'El Sabio':'sage', 'El Cuidador':'caregiver', 'El Creador':'creator' } as const;
const domain = 'conscientiousness';

// Same published key as the questionnaire. The simulation neither reads
// a person's answers nor saves any of its choices.
function ExampleScore() {
  const [answer, setAnswer] = useState(4);
  const [trying, setTrying] = useState(false);
  const sample = [4, 4, 4, answer, 3, 4];
  const answers = Array<number>(30).fill(3);
  BFI2S_KEY[domain].forEach((item, index) => { answers[Math.abs(item) - 1] = sample[index]; });
  const points = bfi2sPoints(answers, domain);
  const items = bfi2sContributions(answers, domain);
  const example = items.find(item => item.number === 17)!;
  return <>
    <p>Una historia cuenta una ocasión. Para mirar lo habitual, podés responder 30 frases sobre vos. El cuestionario Big Five las reúne en cinco aspectos. Este es uno de ellos.</p>
    <div className={styles.sampleCard}>
      <AspectIllustration domain={domain} />
      <div><strong>Hábitos y tareas</strong><span>{answerHighlights(answers, domain).text}</span></div>
    </div>
    <p>Esta tarjeta resume dos de las seis respuestas ficticias sobre responsabilidad. El promedio usa las seis. Podés cambiar una y ver qué pasa.</p>
    <details onToggle={event => setTrying(event.currentTarget.open)}><summary>Probá cambiar una respuesta</summary>
      <label className={styles.trial}>
        <span>17. «{BFI2S_ITEMS[16]}»</span>
        <select aria-label="Respuesta de ejemplo a la frase 17" value={answer} onChange={e => setAnswer(Number(e.target.value))}>
          {BFI2S_CHOICES.map((label, i) => <option key={label} value={i + 1}>{i + 1} · {label}</option>)}
        </select>
      </label>
      <div className={styles.math} aria-live="polite" aria-atomic="true">
        <div>La frase habla de desorganización. Cuanto más de acuerdo estés, menos aporta a la tendencia a organizarte. En el ejemplo, 6 − {answer} = {example.contribution}.</div>
        <div className={styles.total}><span>{items.map(i => i.contribution).join(' + ')} = {points}</span>
          <strong>{points} ÷ {items.length} {meanResult(points, items.length)}</strong></div>
      </div>
      <ScaleExplanation entry={example} />
      <table><thead><tr><th>Frase</th><th>Elección</th><th>Aporte</th></tr></thead>
        <tbody>{items.map(({ number, response, contribution, inverted }) => <tr key={number} data-item={number} data-value={contribution} data-selected={trying && number === example.number || undefined}>
          <th scope="row">{number}. {BFI2S_ITEMS[number - 1]}</th>
          <td>{response}</td><td>{inverted ? '6 − ' + response + ' = ' + contribution : contribution}</td>
        </tr>)}</tbody>
      </table>
      <p>El promedio va de 1 a 5 y se redondea a dos decimales. Describe respuestas. No es una nota, un porcentaje ni una comparación con otras personas.</p>
      <a href={BFI2S_SOURCE} target="_blank" rel="noreferrer">BFI-2-S en español · clave de John y Soto (PDF)</a>
    </details>
    <details><summary>¿Y si escribo sin responder el cuestionario?</summary>
      <p>Podés leer la interpretación de la IA sin recibir estos cinco promedios. Un experimento aparte intenta estimar rasgos leyendo únicamente lo que escribís como respuesta libre.</p>
      <p>El modelo convierte textos en números con DistilBERT y estima cinco valores con Ridge. Se entrenó con ensayos en inglés. Probar traducciones no reproduce cómo escribe la gente en español. Falta evidencia para mostrarte esas cifras como resultados personales.</p>
    </details>
  </>;
}

function Perspectives({ story }: { story: typeof stories[number] }) {
  const [selected, setSelected] = useState(0);
  return <>
    <p>{story.first} {story.other} La IA puede sugerir posibilidades y equivocarse.</p>
    <p>Elegí qué mirar para hacerte otra pregunta.</p>
    <div className={styles.views} role="group" aria-label="Perspectivas de la situación">
      {views.map(([name, Icon], index) => <button key={name} type="button" aria-pressed={selected === index} onClick={() => setSelected(index)}>
        <Icon size={20} aria-hidden="true" /><span>{name}</span>
      </button>)}
    </div>
    <blockquote aria-live="polite">{story.questions[selected]}</blockquote>
    <details>
      <summary>De dónde vienen estas ideas</summary>
      <p>Jung llamó sensación a la atención a los hechos concretos, intuición a imaginar posibilidades, pensamiento a examinar razones y sentimiento a considerar valores. La pregunta que elegiste se inspira en «{views[selected][2]}».</p>
      <div className={styles.figure}><ArchetypePrint archetype={figures[story.symbol]} />
        <p><strong>{story.symbol}.</strong> Otra manera de pensar la misma situación es imaginar un personaje. {story.metaphor}</p>
      </div>
      <p>Umbra usa seis imágenes inspiradas en los arquetipos de Carol Pearson. Podés no identificarte con ninguna. Un promedio del cuestionario no determina una figura ni mide una función de Jung.</p>
    </details>
  </>;
}

function Choice({ story }: { story: typeof stories[number] }) {
  const [step, setStep] = useState(0);
  return <>
    <p>Una actividad es una invitación. Podés elegir otra, adaptarla o dejarla pasar. Probalo en este ejemplo.</p>
    <blockquote aria-live="polite">{step === 2 ? 'Está bien terminar acá. Podés volver a pensarlo cuando quieras.' : story.steps[step]}</blockquote>
    <div className={styles.decide}>
      <button type="button" onClick={() => setStep(step === 1 ? 0 : 1)}>{step === 1 ? 'Volver a la primera idea' : 'Ver otra idea'}</button>
      <button type="button" disabled={step === 2} onClick={() => setStep(2)}>Dejarla pasar</button>
    </div>
    <details><summary>Por qué la decisión es tuya</summary>
      <p>La computación positiva, propuesta por Calvo y Peters, orienta el diseño de herramientas que respetan tu autonomía. En Umbra podés omitir el cuestionario, discutir una interpretación y decidir si querés seguir una sugerencia.</p>
      <p>Marcar una actividad registra una acción. Para saber si te ayudó, hace falta conocer tu experiencia. Umbra no ha demostrado que estas actividades mejoren el bienestar.</p>
    </details>
  </>;
}

export function Walkthrough() {
  const [page, setPage] = useState(0);
  const changeArt = useContext(GuidePage);
  const [topic, setTopic] = useState(0);
  const frame = useRef<HTMLDivElement>(null);
  const id = useId();
  const current = pages[page];
  const story = stories[topic];
  const end = page === pages.length - 1;
  function choose(index: number) {
    if (index < 0 || index >= pages.length || index === page) return;
    setPage(index);
    changeArt?.(index);
    // Reading an expanded explanation can place the next chapter offscreen.
    // Recheck after React has changed the height, including in landscape.
    requestAnimationFrame(() => {
      const root = frame.current;
      if (!root) return;
      const top = root.getBoundingClientRect().top;
      const inset = window.innerWidth <= 820 ? 64 : 8;
      if (top < inset || top > Math.max(inset + 24, window.innerHeight - 490)) {
        root.scrollIntoView({ block:'start', behavior:'instant' });
      }
    });
  }
  const turn = usePageTurn(page, true, by => choose(page + by));
  return <div className={styles.example} role="group" aria-label="Cómo funciona Umbra paso a paso" ref={frame}>
    <label className={styles.topic}>Ejemplo ficticio
      <span><select aria-label="Tema del ejemplo" value={topic} onChange={e => {setTopic(Number(e.target.value)); choose(0);}}>
        {stories.map((item, i) => <option key={item.topic} value={i}>{item.topic}</option>)}
      </select><CaretDown size={16} aria-hidden="true" /></span>
    </label>
    <div className={styles.chapters} aria-label="Partes del ejemplo" role="group">
      {pages.map(({name}, index) => <button type="button" key={name} aria-pressed={index === page}
        aria-label={name} aria-controls={id} onClick={() => choose(index)}>
        <span aria-hidden="true">0{index + 1}</span><span>{name}</span>
      </button>)}
    </div>
    <m.div {...turn} id={id} className={styles.stage}>
      <div key={topic + '-' + page} className={styles.spread}>
        <header>
          <PrintSeal subject={page === 0 ? story.art : page === 1 ? 'writing' : page === 2 ? 'talking' : 'helping'} />
          <div aria-live="polite" aria-atomic="true">
            <span>{page + 1} de {pages.length} · {story.topic}</span>
            <h3>{current.title}</h3>
          </div>
        </header>
        {page === 0 && <>
          <blockquote>«{story.quote}»</blockquote>
          <p>Eso es lo que contó la persona. Antes de sacar conclusiones, vale la pena preguntar un poco más.</p>
          <p><strong>{story.missing}</strong></p>
          <p>En Umbra podés responder con tus palabras, elegir opciones y aclarar cuándo te pasa algo distinto.</p>
        </>}
        {page === 1 && <ExampleScore />}
        {page === 2 && <Perspectives story={story} />}
        {page === 3 && <Choice story={story} />}
      </div>
    </m.div>
    <div className={styles.controls}>
      <button type="button" disabled={page === 0} onClick={() => choose(page - 1)}><ArrowLeft size={17} aria-hidden="true" /> Anterior</button>
      <button type="button" onClick={() => choose(end ? 0 : page + 1)}>
        {end ? <>Volver al inicio <ArrowCounterClockwise size={17} aria-hidden="true" /></>
          : <>Seguir <ArrowRight size={17} aria-hidden="true" /></>}
      </button>
    </div>
  </div>;
}
