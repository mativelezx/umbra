'use client';

import { useState, type CSSProperties, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, ArrowsClockwise, Check, Eye, Heart, Lightbulb, Scales, X } from '@phosphor-icons/react';
import { DotScale } from '@/components/assessment/DotScale';
import { ScaleExplanation } from '@/components/assessment/ScaleExplanation';
import { meanResult } from '@/components/assessment/meanText';
import { ArchetypePrint } from '@/components/dashboard/ArchetypePrint';
import { TopicIcon } from '@/components/portrait/TopicIcon';
import { BFI2S_CHOICES, BFI2S_ITEMS, BFI2S_KEY, BFI2S_SOURCE, bfi2sContributions, bfi2sPoints } from '@/lib/assessment/bfi2s';
import type { FigureName } from '@/types';
import { stories } from './stories';
import styles from './Guide.module.css';

type Story = typeof stories[number];

/** Four things that never look the same in Umbra. The scene says which one is
 * on screen: black while it is the person's, blank when a model supposes it. */
export const chapters: { name: string; soft?: boolean; figure: FigureName; history: boolean; title: ReactNode; text: string }[] = [
  { name: 'Tus palabras', figure: 'talking', history: true, title: <>Tus <b>palabras.</b></>, text: 'Quedan como las escribiste.' },
  { name: 'Una cuenta', figure: 'arranging', history: true, title: <>Una cuenta con <b>tus respuestas.</b></>, text: 'La hace una división, no la IA.' },
  { name: 'Una suposición', soft: true, figure: 'wondering', history: false, title: <span className={styles.soft}>Una suposición.</span>, text: 'Borrosa a propósito. Si no te representa, la sacás.' },
  { name: 'Tu decisión', figure: 'deciding', history: true, title: <>Tu <b>decisión.</b></>, text: 'Nadie la toma por vos.' },
];
export const lenses = [
  { name: 'Hechos', Icon: Eye, idea: 'sensación' }, { name: 'Ideas', Icon: Lightbulb, idea: 'intuición' },
  { name: 'Razones', Icon: Scales, idea: 'pensamiento' }, { name: 'Valores', Icon: Heart, idea: 'sentimiento' },
] as const;
const figures = { 'El Explorador': 'explorer', 'El Sabio': 'sage', 'El Cuidador': 'caregiver', 'El Creador': 'creator' } as const;
const domain = 'conscientiousness';
const trial = BFI2S_KEY[domain].indexOf(-17);

export function Situation({ chapter, onChapter }: { chapter: number; onChapter: (chapter: number) => void }) {
  const [topic, setTopic] = useState(0);
  const story = stories[topic];
  return <>
    <ol className={styles.thread} style={{ '--at': chapter } as CSSProperties} aria-label="Partes del ejemplo">{chapters.map(({ name, soft }, i) =>
      <li key={name} data-past={i <= chapter || undefined} data-soft={soft}><button type="button" aria-current={i === chapter ? 'step' : undefined} onClick={() => onChapter(i)}>
        <i aria-hidden="true" /><span>{name}</span>
      </button></li>)}</ol>
    <div key={chapter} className={styles.part}>
      {chapter === 0 && <Words topic={topic} onTopic={setTopic} />}
      {chapter === 1 && <Sum />}
      {chapter === 2 && <Guess key={topic} story={story} />}
      {chapter === 3 && <Choice key={topic} story={story} />}
    </div>
    {chapter < chapters.length - 1 && <div className={styles.turn}>
      {chapter > 0 && <button type="button" className="quiet-act" onClick={() => onChapter(chapter - 1)}><ArrowLeft size={20} aria-hidden="true" /> Anterior</button>}
      <button type="button" className="act" onClick={() => onChapter(chapter + 1)}>Seguir <ArrowRight size={20} aria-hidden="true" /></button>
    </div>}
  </>;
}

function Words({ topic, onTopic }: { topic: number; onTopic: (topic: number) => void }) {
  const story = stories[topic];
  return <>
    <h2 id="como-title" tabIndex={-1} className="voice">Contás algo <b>que te pasó</b></h2>
    <p>Elegí una situación y seguila hasta el final.</p>
    <div className={styles.topics} role="group" aria-label="Situación del ejemplo">{stories.map((item, i) =>
      <button type="button" key={item.topic} className="chip" aria-pressed={i === topic} onClick={() => onTopic(i)}><TopicIcon index={item.sign} size={18} />{item.topic}</button>)}</div>
    <div key={topic} className={styles.talk} aria-live="polite">
      <blockquote>{story.quote}</blockquote>
      <p><span>Umbra pregunta antes de concluir</span>{story.missing}</p>
    </div>
  </>;
}

// Same published key as the questionnaire. The simulation neither reads a
// person's answers nor saves any of its choices.
function Sum() {
  const [answer, setAnswer] = useState(4);
  const answers = Array<number>(30).fill(3);
  BFI2S_KEY[domain].forEach((item, i) => { answers[Math.abs(item) - 1] = [4, 4, 4, answer, 3, 4][i]; });
  const points = bfi2sPoints(answers, domain);
  const items = bfi2sContributions(answers, domain);
  const example = items[trial];
  return <>
    <h2 id="como-title" tabIndex={-1} className="voice">Marcás cómo <b>solés ser</b></h2>
    <p>Una historia cuenta una sola vez. Para mirar lo habitual hay 30 frases; estas seis forman un aspecto, <strong>Hábitos y tareas</strong>. Cambiá una y mirá la cuenta.</p>
    <fieldset className={styles.phrase} data-said={answer}>
      <legend>«{BFI2S_ITEMS[16]}»</legend>
      <div>{BFI2S_CHOICES.map((choice, i) => <label key={choice}>
        <input type="radio" name="guide-example" value={i + 1} checked={answer === i + 1} onChange={() => setAnswer(i + 1)} />
        <span><b aria-hidden="true">{i + 1}</b><span className="sr-only">{choice}</span></span>
      </label>)}</div>
      <p aria-hidden="true"><b key={answer}>{BFI2S_CHOICES[answer - 1]}</b></p>
    </fieldset>
    <div className={styles.sum}>
      <DotScale values={items.map(item => item.contribution)} mark={trial} className={styles.dots} />
      <div aria-live="polite" aria-atomic="true">
        <p>{items.map((item, i) => <span key={item.number}>{i > 0 && ' + '}{i === trial ? <b>{item.contribution}</b> : item.contribution}</span>)} = {points}</p>
        <strong>{points} ÷ {items.length} {meanResult(points, items.length)}</strong>
      </div>
      <p>Habla de desorden: cuanto más de acuerdo, menos suma (<span className={styles.math}>6 − {answer} = {example.contribution}</span>).</p>
    </div>
    <div className={styles.folds}>
      <details><summary>Ver las seis frases</summary>
        <table><thead><tr><th>Frase</th><th>Elección</th><th>Suma</th></tr></thead>
          <tbody>{items.map(({ number, response, contribution, inverted }) => <tr key={number} data-item={number} data-value={contribution} data-selected={number === example.number || undefined}>
            <th scope="row">{number}. {BFI2S_ITEMS[number - 1]}</th>
            <td>{response}</td><td>{inverted ? `6 − ${response} = ${contribution}` : contribution}</td>
          </tr>)}</tbody>
        </table>
        <ScaleExplanation entry={example} />
        <p>El promedio va de 1 a 5 y se redondea a dos decimales. Describe respuestas: no es una nota, un porcentaje ni una comparación con otras personas.</p>
        <a href={BFI2S_SOURCE} target="_blank" rel="noreferrer">BFI-2-S en español y su clave, de John y Soto (PDF)</a>
      </details>
    </div>
  </>;
}

function Guess({ story }: { story: Story }) {
  const [lens, setLens] = useState(0);
  return <>
    <h2 id="como-title" tabIndex={-1} className="voice">La IA no sabe. <span className={styles.soft}>Supone.</span></h2>
    <p>Por eso propone más de una explicación, y ninguna es un dato.</p>
    <ul className={styles.guesses}><li>{story.first}</li><li>{story.other}</li></ul>
    <p>Para no quedarte con la primera, miralo desde otro lado:</p>
    <div className={styles.topics} role="group" aria-label="Maneras de mirar la situación">{lenses.map(({ name, Icon }, i) =>
      <button type="button" key={name} className="chip" aria-pressed={lens === i} onClick={() => setLens(i)}><Icon size={18} aria-hidden="true" />{name}</button>)}</div>
    <p className={styles.question} aria-live="polite"><span key={lens} className="voice">{story.questions[lens]}</span></p>
    <div className={styles.folds}>
      <details><summary>De dónde vienen estas miradas</summary>
        <p>De cuatro ideas de Jung. A la que elegiste la llamó «{lenses[lens].idea}».</p>
        <div className={styles.character}><ArchetypePrint archetype={figures[story.symbol]} />
          <p><strong>{story.symbol}.</strong> Otra manera es imaginar un personaje: {story.metaphor}</p></div>
        <p>Ningún promedio del cuestionario decide qué personaje te toca ni mide una idea de Jung.</p>
        <a href="#jung">Leer sobre las ideas de Jung</a>
      </details>
    </div>
  </>;
}

function Choice({ story }: { story: Story }) {
  const [step, setStep] = useState(0);
  const [verdict, setVerdict] = useState<'try' | 'skip' | null>(null);
  return <>
    <h2 id="como-title" tabIndex={-1} className="voice">Decidís <b>qué hacer</b></h2>
    <p>Una actividad es una invitación. Probá las tres salidas.</p>
    <blockquote key={step} className={styles.step} data-taken={verdict ?? undefined}>{story.steps[step]}</blockquote>
    <div className={styles.topics} role="group" aria-label="Qué hacer con la actividad">
      <button type="button" className="chip" aria-pressed={verdict === 'try'} onClick={() => setVerdict(verdict === 'try' ? null : 'try')}><Check size={18} weight="bold" aria-hidden="true" />La pruebo</button>
      <button type="button" className="chip" onClick={() => { setStep(1 - step); setVerdict(null); }}><ArrowsClockwise size={18} aria-hidden="true" />Ver otra</button>
      <button type="button" className="chip" aria-pressed={verdict === 'skip'} onClick={() => setVerdict(verdict === 'skip' ? null : 'skip')}><X size={18} weight="bold" aria-hidden="true" />La dejo pasar</button>
    </div>
    <p role="status" className={styles.outcome}>{verdict === 'try' ? 'En tu cuenta queda con sus pasos, para marcar lo que vayas haciendo.'
      : verdict === 'skip' ? 'Está bien terminar acá. No hay racha que perder.' : 'Tocá una y mirá qué cambia.'}</p>
    <div className={styles.folds}>
      <details><summary>Por qué la decisión es tuya</summary>
        <p>La computación positiva, de Calvo y Peters, propone herramientas que respeten tu autonomía. En Umbra podés saltear el cuestionario, discutir una interpretación y no seguir una sugerencia.</p>
        <p>Marcar una actividad registra una acción. No está demostrado que estas actividades mejoren el bienestar.</p>
      </details>
    </div>
  </>;
}
