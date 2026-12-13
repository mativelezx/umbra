'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, ArrowCounterClockwise, CaretDown, Check, ChatCircle } from '@phosphor-icons/react';
import { LocalQuestion, useLocalQuestion } from '@/components/demo/LocalQuestion';
import { BrandMark } from '@/components/layout/BrandMark';
import { episodes, exampleContext, exampleReply, exampleReport, exampleTurns } from '@/lib/demo/context-case';
import { bfi2sContributions, BFI2S_ATTRIBUTION } from '@/lib/assessment/bfi2s';
import { comparison, marginLabel, nextContrastQuestion } from '@/lib/onboarding/contrast';
import { ComparisonPicker } from '@/components/onboarding/cards/ComparisonPicker';
import type { ReflectionReview } from '@/types';
import { ReflectionCard } from './ReflectionCard';
import { SourceList } from './SourceList';
import styles from './CaseStudy.module.css';

const chapters = ['Un recuerdo', 'La otra vez', 'Tu margen', 'Un detalle', 'La propuesta', 'El chat'];

/** Two ink contours shift as the contrast changes. No visual score. */
function Contours({ step, offset }: { step: number; offset: number }) {
  return <svg className={styles.plate} viewBox="0 0 360 280" aria-hidden="true" fill="none">
    <g className={styles.flow} stroke="currentColor" strokeWidth=".65">
      {Array.from({ length: 38 }, (_, i) => {
        const a = i * 2.38;
        return <path key={i} d={`M-12 ${130 + a} C65 ${182 + a} 92 ${14 + a + step * 6} 179 ${127 + a * .75} S294 ${208 - a + offset} 372 ${92 + a}`} />;
      })}
    </g>
    <circle cx={84 + step * 36} cy={63 + offset * .35} r="22" fill="currentColor" />
    <path d="M180 24V251" stroke="currentColor" opacity=".4" strokeDasharray="1 6" />
  </svg>;
}

function ExampleCalculation() {
  const values = bfi2sContributions(exampleReport.answers, 'conscientiousness');
  const reverse = values.find(value => value.inverted)!;
  return <details className={styles.notes}>
    <summary>Cómo se calculó ese rasgo <CaretDown size={16} aria-hidden="true" /></summary>
    <p>De las 30 respuestas ficticias de Juli, seis forman el promedio de Responsabilidad. Hablan de organización, constancia y cuidado en las tareas.</p>
    <p>Algunas frases apuntan en sentido contrario. En la pregunta {reverse.number}, Juli eligió {reverse.response}. Para que todas apunten en la misma dirección se calcula 6 − {reverse.response} = {reverse.contribution}.</p>
    <p className={styles.sum}>({values.map(value => value.contribution).join(' + ')}) ÷ {values.length} = {exampleReport.scores.conscientiousness.toFixed(2).replace('.', ',')}</p>
    <p>Este promedio describe cómo se ve Juli en una escala de 1 a 5. No mide la calidad de su trabajo ni predice qué decisión va a tomar.</p>
    <p className={styles.small}>{BFI2S_ATTRIBUTION}</p>
  </details>;
}

function SampleChat({ choices, review }: { choices: string[]; review: ReflectionReview }) {
  const [choice, setChoice] = useState<'why' | 'next' | 'report'>('why');
  const { query, clear, submit } = useLocalQuestion();
  const ask = !query ? choice : query.topic === 'practice' ? 'next'
    : query.topic === 'why' || query.topic === 'report' ? query.topic : null;
  const [enabled, setEnabled] = useState(true);
  const withReport = enabled && ask === 'report';
  const context = exampleContext(choices, review, withReport);
  const message = ask ? exampleReply(context, ask, enabled) : null;
  const sources = context.sources.filter(record => message?.ids.includes(record.id));
  const questions = [{ id: 'why', title: '¿Cómo llegaste a eso?' }, { id: 'next', title: '¿Qué puedo probar?' },
    { id: 'report', title: '¿Y con el cuestionario?' }] as const;
  return <>
    <div className={styles.chatTools}>
      <label><input type="checkbox" checked={enabled} onChange={event => { clear(); setEnabled(event.target.checked); }} />Usar contexto</label>
      <span>{!enabled ? 'Solo mi mensaje' : context.interview === 'dismissed' ? 'Entrevista excluida' : 'Entrevista disponible'}</span>
    </div>
    <div className={styles.asks} role="group" aria-label="Preguntas preparadas">
      {questions.map(q => <button type="button" key={q.id} aria-pressed={ask === q.id} onClick={() => { clear(); setChoice(q.id); }}>{q.title}</button>)}
    </div>
    {enabled && <LocalQuestion query={query} submit={submit} match={questions.find(q => q.id === ask)?.title}
      hint="Buscá una respuesta preparada sobre el origen, el próximo paso o el cuestionario de Juli." />}
    {withReport && <p className={styles.small}>Para esta respuesta se suman los promedios de un cuestionario ficticio de Juli.</p>}
    {message && <div aria-live="polite" className={styles.message}>
      <BrandMark /><p key={message.text}>{message.text}</p>
    </div>}
    {!!sources.length && <details className={styles.notes} key={ask}>
      <summary>¿En qué se basó? <CaretDown size={16} aria-hidden="true" /></summary>
      <SourceList sources={sources} />
    </details>}
    {withReport && <ExampleCalculation />}
    <details className={styles.notes}>
      <summary>Qué recibe el chat en la app <CaretDown size={16} aria-hidden="true" /></summary>
      {enabled ? <>
        <p>En esta simulación hay {context.sources.length} registros disponibles. Si descartás la idea, la entrevista deja de formar parte del contexto.</p>
        {context.sources.length > 0 && <SourceList sources={context.sources} />}
        <p>Con una cuenta, el chat puede recibir también los promedios del cuestionario opcional y hasta diez mensajes recientes de esa conversación. Cada respuesta puede citar solo registros disponibles.</p>
      </> : <p>Con el contexto apagado se envía solo el mensaje actual para generar la respuesta.</p>}
      <p>En la app, el modelo experimental analiza la escritura libre. Las opciones sirven para interpretar la situación. El cuestionario se calcula por separado. Una hipótesis es una posibilidad que podés poner a prueba.</p>
    </details>
    <p className={styles.small}>Las respuestas de este ejemplo están preparadas. El chat con IA requiere una cuenta y el servicio de generación activo.</p>
  </>;
}

export function CaseStudy({ returnLink }: { returnLink?: ReactNode }) {
  const [choices, setChoices] = useState<string[]>([]);
  const [pair, setPair] = useState<string | null>(null);
  const [position, setPosition] = useState<number | null>(null);
  const [review, setReview] = useState<ReflectionReview>('unreviewed');
  const [chat, setChat] = useState(false);
  const step = chat ? 5 : choices.length;
  const chapter = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  const q = nextContrastQuestion(exampleTurns(choices), false);
  const context = exampleContext(choices, review);
  const story = episodes[Number(choices[0])];
  const label = q && position !== null ? marginLabel(q.id, position) : undefined;

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    chapter.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [step]);
  function select(value: string) {
    setReview('unreviewed');
    setChoices(previous => [...previous, value]);
  }
  function back() {
    if (chat) { setChat(false); return; }
    if (step === 1) setPair(null);
    if (step === 2) setPosition(null);
    setChoices(previous => previous.slice(0, -1));
  }
  function begin() {
    setChat(false);
    setPosition(null);
    setPair(null);
    setReview('unreviewed');
    setChoices([]);
  }
  return <main className={styles.stage}>
    <header className={styles.header}>
      <div><BrandMark />Umbra</div>
      {step > 0 ? <button type="button" onClick={begin}><ArrowCounterClockwise size={17} />Reiniciar</button>
        : returnLink ?? <span>Ejemplo sin conexión</span>}
    </header>
    <div className={styles.grid}>
      <aside className={styles.aside}>
        <div className={styles.folio}>Caso ficticio · {String(step + 1).padStart(2, '0')} / 06</div>
        <Contours step={step} offset={((position ?? 50) - 50) * .68} />
        <div className={styles.caption}>
          <h2>{story ? story.title : 'Un mismo recuerdo puede abrir preguntas distintas.'}</h2>
          <p>{story && context.interview !== 'dismissed' ? story.text : 'Este recorrido usa escenas inventadas. Tus elecciones no se envían ni se guardan.'}</p>
        </div>
      </aside>
      <div className={styles.page} key={step} tabIndex={-1} ref={chapter} role="region" aria-label={chapters[step]}>
        <nav className={styles.step} aria-label="Recorrido del ejemplo">
          {step > 0 && <button onClick={back} type="button" aria-label="Volver al paso anterior"><ArrowLeft size={18} aria-hidden="true" /></button>}
          <span>{chapters[step]}</span>
          <div aria-hidden="true">{chapters.map((name, index) => <i key={name} data-on={index <= step} />)}</div>
        </nav>
        {step === 0 && <>
          <h1>Elegí la historia de Juli.</h1>
          <p>En la entrevista real contarías algo que viviste. Acá podés elegir una escena y probar cómo cambia la conversación.</p>
          <div className={styles.list}>{episodes.map(({ title, text }, i) => <button type="button" key={title} onClick={() => select(String(i))}>
            <span><strong>{title}</strong><span>{text}</span></span><ArrowRight size={20} />
          </button>)}</div>
        </>}
        {q && <h1>{q.prompt}</h1>}
        {q?.id === comparison.id && <>
          <ComparisonPicker value={pair} onChange={setPair} />
          <button type="button" disabled={!pair} className={styles.primary} onClick={() => pair && select(pair)}>
            Continuar <ArrowRight size={17} />
          </button>
        </>}
        {q?.type === 'multi_choice' && q.id !== comparison.id && <div className={styles.list}>{q.options.map(({ id, label }) =>
          <button key={id} type="button" onClick={() => select(id)}>{label}<ArrowRight size={18} /></button>)}</div>}
        {q?.type === 'polarity' && <div className={styles.axis}>
          <output aria-live="polite">{label ?? 'Elegí una posición'}</output>
          <input type="range" min={0} max={100} step={25} value={position ?? 50} aria-label={q.prompt}
            aria-valuetext={label ?? 'Sin elegir'}
            onChange={event => setPosition(event.target.valueAsNumber)} onClick={event => setPosition(event.currentTarget.valueAsNumber)} />
          <div>
            <button type="button" onClick={() => setPosition(0)}>{q.leftPole.label}</button>
            <button type="button" onClick={() => setPosition(100)}>{q.rightPole.label}</button>
          </div>
          <button type="button" onClick={() => setPosition(50)}>Elegir el punto medio</button>
          <button type="button" className={styles.primary} onClick={() => position !== null && select(String(position))} disabled={position === null}>
            Continuar <ArrowRight size={17} />
          </button>
        </div>}
        {step === 4 && <>
          {context.reflection ? <ReflectionCard context={context} onReview={setReview} example /> : <>
            <h1>Falta un dato para comparar.</h1>
            <p>¿Qué ocurrió antes de tomar la primera decisión cada vez? Una diferencia concreta ayudaría a entender qué cambió.</p>
          </>}
          <button className={styles.primary} type="button" onClick={() => setChat(true)}>Ver cómo sigue el chat <ChatCircle size={17} /></button>
        </>}
        {chat && <>
          <h1>La conversación de Juli</h1>
          <SampleChat choices={choices} review={review} />
          <button type="button" className={styles.primary} onClick={begin}>Probar otro recorrido <ArrowCounterClockwise size={17} /></button>
        </>}
      </div>
    </div>
    <footer className={styles.footer}><span><Check size={15} aria-hidden="true" /> Ejemplo guiado sin IA en vivo</span>
      <span>Sin cuenta · Sin guardar datos</span></footer>
  </main>;
}
