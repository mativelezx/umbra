'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, ArrowCounterClockwise, ArrowsSplit, ChatCircle } from '@phosphor-icons/react';
import { AskedQuestion, LocalQuestion, useLocalQuestion } from '@/components/demo/LocalQuestion';
import { BrandMark } from '@/components/layout/BrandMark';
import { Room } from '@/components/layout/Room';
import { ComparisonPicker } from '@/components/onboarding/cards/ComparisonPicker';
import { OptionPicks } from '@/components/onboarding/cards/OptionPicks';
import { positionNames } from '@/components/onboarding/cards/PolarityCard';
import { Slide } from '@/components/portrait/Slide';
import { bfi2sContributions, BFI2S_ATTRIBUTION } from '@/lib/assessment/bfi2s';
import { episodes, exampleContext, exampleReply, exampleReport, exampleTurns } from '@/lib/demo/context-case';
import { comparison, nextContrastQuestion } from '@/lib/onboarding/contrast';
import { readableAnswer } from '@/lib/profile/context';
import type { FigureName, ReflectionReview } from '@/types';
import interview from '@/components/portrait/Portrait.module.css';
import { HistoryChoice } from './HistoryChoice';
import { Idea, IdeaOutside, ideaOrigin } from './Idea';
import { SourceList } from './SourceList';
import styles from './CaseStudy.module.css';

/** Tell, compare, choose, look closer, see what comes out of it and ask. */
const chapters: { name: string; figure: FigureName }[] = [
  { name: 'Un recuerdo', figure: 'talking' }, { name: 'La otra vez', figure: 'forking' }, { name: 'Tu margen', figure: 'walking' },
  { name: 'Un detalle', figure: 'wondering' }, { name: 'La propuesta', figure: 'history' }, { name: 'El chat', figure: 'talking' },
];

function ExampleCalculation() {
  const values = bfi2sContributions(exampleReport.answers, 'conscientiousness');
  const reverse = values.find(value => value.inverted)!;
  return <details>
    <summary>Cómo se calculó ese rasgo</summary>
    <p>De las 30 respuestas ficticias de Juli, seis forman el promedio de «Hábitos y tareas». Hablan de organización, constancia y cuidado en las tareas.</p>
    <p>Algunas frases apuntan en sentido contrario. En la pregunta {reverse.number}, Juli eligió {reverse.response}. Para que todas apunten en la misma dirección se calcula 6 − {reverse.response} = {reverse.contribution}.</p>
    <p className={styles.sum}>({values.map(value => value.contribution).join(' + ')}) ÷ {values.length} = {exampleReport.scores.conscientiousness.toFixed(2).replace('.', ',')}</p>
    <p>Este promedio describe cómo se ve Juli en una escala de 1 a 5. No mide la calidad de su trabajo ni predice qué decisión va a tomar.</p>
    <p>{BFI2S_ATTRIBUTION}</p>
  </details>;
}

function SampleChat({ choices, review, enabled, onEnable }: {
  choices: string[]; review: ReflectionReview; enabled: boolean; onEnable: (value: boolean) => void;
}) {
  const [choice, setChoice] = useState<'why' | 'next' | 'report'>('why');
  const { query, clear, submit } = useLocalQuestion();
  const ask = !query ? choice : query.topic === 'practice' ? 'next'
    : query.topic === 'why' || query.topic === 'report' ? query.topic : null;
  const withReport = enabled && ask === 'report';
  const context = exampleContext(choices, review, withReport);
  const message = ask ? exampleReply(context, ask, enabled) : null;
  const sources = context.sources.filter(record => message?.ids.includes(record.id));
  const questions = [{ id: 'why', title: '¿Cómo llegaste a eso?' }, { id: 'next', title: '¿Qué puedo probar?' },
    { id: 'report', title: '¿Y con el cuestionario?' }] as const;
  return <div className={interview.talk}>
    <h1 tabIndex={-1}>La conversación <b>de Juli</b></h1>
    <HistoryChoice enabled={enabled} onChange={value => { clear(); onEnable(value); }} history="Con su historia" message="Solo su mensaje" />
    {enabled && context.interview === 'dismissed' && <p className={interview.hint}>Descartaste la idea: su entrevista queda afuera.</p>}
    <div className={interview.chips} role="group" aria-label="Preguntas preparadas">
      {questions.map(q => <button type="button" key={q.id} className="chip" aria-pressed={ask === q.id} onClick={() => { clear(); setChoice(q.id); }}>{q.title}</button>)}
    </div>
    {enabled && <AskedQuestion query={query} match={questions.find(q => q.id === ask)?.title} />}
    {message && <div aria-live="polite" className={interview.reply}><BrandMark /><div key={message.text}><p>{message.text}</p></div></div>}
    {withReport && <p className={interview.hint}>Para esta respuesta se suman los promedios de un cuestionario ficticio de Juli.</p>}
    <div className={styles.notes}>
      {!!sources.length && <details key={ask}><summary>Leer lo que contestó</summary><SourceList sources={sources} /></details>}
      {withReport && <ExampleCalculation />}
      <details>
        <summary>Qué recibe el chat en la app</summary>
        {enabled ? <>
          <p>En esta simulación hay {context.sources.length} registros disponibles. Si descartás la idea, la entrevista deja de formar parte del contexto.</p>
          {context.sources.length > 0 && <SourceList sources={context.sources} />}
          <p>Con una cuenta, el chat puede recibir también los promedios del cuestionario opcional y hasta diez mensajes recientes de esa conversación. Cada respuesta puede citar solo registros disponibles.</p>
        </> : <p>Con «Solo su mensaje», la app envía únicamente el mensaje actual para generar la respuesta.</p>}
        <p>En la app, el modelo experimental analiza la escritura libre. Las opciones sirven para interpretar la situación. El cuestionario se calcula por separado. Una hipótesis es una posibilidad que podés poner a prueba.</p>
      </details>
    </div>
    {enabled && <LocalQuestion submit={submit} hint="Hay respuestas preparadas sobre el origen, el próximo paso y el cuestionario de Juli." />}
  </div>;
}

export function CaseStudy({ returnLink }: { returnLink?: ReactNode }) {
  const [choices, setChoices] = useState<string[]>([]);
  const [pair, setPair] = useState<string | null>(null);
  const [position, setPosition] = useState<number | null>(null);
  const [review, setReview] = useState<ReflectionReview>('unreviewed');
  const [chat, setChat] = useState(false);
  const [history, setHistory] = useState(true);
  const step = chat ? 5 : choices.length;
  const chapter = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  const q = nextContrastQuestion(exampleTurns(choices), false);
  const context = exampleContext(choices, review);
  const story = episodes[Number(choices[0])];
  const outside = context.interview === 'dismissed';

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    chapter.current?.querySelector('h1')?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [step]);
  function select(value: string) {
    setReview('unreviewed');
    setChoices(previous => [...previous, value]);
  }
  function back() {
    if (chat) { setChat(false); setHistory(true); return; }
    if (step === 1) setPair(null);
    if (step === 2) setPosition(null);
    setChoices(previous => previous.slice(0, -1));
  }
  function begin() {
    setChat(false);
    setHistory(true);
    setPosition(null);
    setPair(null);
    setReview('unreviewed');
    setChoices([]);
  }

  // Black while the page stands on what Juli told, blank before and without it.
  const scene = !story ? { history: false, title: <>Un recuerdo abre <b>preguntas distintas.</b></> }
    : outside ? { history: false, title: <>Su historia quedó <b>afuera.</b></> }
      : chat ? { history, title: history ? <>Te responde <b>con su historia.</b></> : <>Te responde <b>solo a su mensaje.</b></> }
        : step === 4 && context.reflection ? { history: true, title: <>Dos cosas que dijo, <b>juntas.</b></>,
          extra: <ol className={interview.joined} aria-label="Respuestas usadas en esta idea">{ideaOrigin(context).sources.map(source =>
            <li key={source.id}><ArrowsSplit size={20} aria-hidden="true" />{readableAnswer(source)}</li>)}</ol> }
          : { history: true, title: <>Lo que contó Juli: <b>{story.title.toLocaleLowerCase('es')}.</b></>, extra: <p className={styles.story}>{story.text}</p> };

  return <Room figure={chapters[step].figure} {...scene} bar={<>
    {step > 0 && <button onClick={back} type="button" aria-label="Volver al paso anterior"><ArrowLeft size={20} aria-hidden="true" /></button>}
    <span>{chapters[step].name}</span>
    <p><span className="sr-only">Paso </span><b>{step + 1}</b> de {chapters.length}</p>
  </>} foot={<>
    <span>Caso ficticio, sin IA en vivo</span>
    {returnLink}
  </>}>
    <div key={step} ref={chapter}>
      {step === 0 && <>
        <h1 tabIndex={-1}>Elegí la historia <b>de Juli</b></h1>
        <p className={interview.guide}>En la entrevista real contarías algo que viviste. Acá elegís una escena y probás cómo cambia la conversación.</p>
        <div className={`picks ${styles.stories}`}>{episodes.map(({ title, text }, i) => <button type="button" className="pick" key={title} onClick={() => select(String(i))}>
          <span><strong>{title}</strong>{text}</span><ArrowRight size={22} aria-hidden="true" />
        </button>)}</div>
      </>}
      {q && <div className={interview.card}>
        <h1 tabIndex={-1}>{q.prompt}</h1>
        <div className={interview.field}>
          {q.id === comparison.id ? <ComparisonPicker value={pair} onChange={setPair} />
            : q.type === 'multi_choice' ? <OptionPicks options={q.options} value={[]} onPick={select} />
              : q.type === 'polarity' && <Slide names={positionNames(q)} value={position} onChange={setPosition} blank="Elegí un punto" label={q.prompt}
                marks={[q.leftPole.label, 'Punto medio', q.rightPole.label]} />}
        </div>
        {(q.id === comparison.id || q.type === 'polarity') && <div className={interview.actions}>
          <button type="button" className="act" disabled={q.type === 'polarity' ? position === null : !pair}
            onClick={() => { if (q.type !== 'polarity') { if (pair) select(pair); } else if (position !== null) select(String(position)); }}>
            Continuar <ArrowRight size={20} aria-hidden="true" />
          </button>
        </div>}
      </div>}
      {step === 4 && <div className={interview.idea}>
        <h1 className="sr-only" tabIndex={-1}>La propuesta</h1>
        <div key={review.slice(0, 1)}>{outside ? <IdeaOutside onReview={setReview} />
          : context.reflection ? <Idea context={context} onReview={setReview}><p className={interview.how}><ArrowsSplit size={19} aria-hidden="true" /> {ideaOrigin(context).how}</p></Idea> : <>
            <h2 className="voice">Falta un dato <b>para comparar.</b></h2>
            <p className={interview.guide}>¿Qué ocurrió antes de tomar la primera decisión cada vez? Una diferencia concreta ayudaría a entender qué cambió.</p>
          </>}</div>
        <div className="acts"><button className={outside ? 'quiet-act' : 'act'} type="button" onClick={() => setChat(true)}>Ver cómo sigue el chat <ChatCircle size={20} aria-hidden="true" /></button></div>
      </div>}
      {chat && <>
        <SampleChat choices={choices} review={review} enabled={history} onEnable={setHistory} />
        <div className="acts"><button type="button" className="quiet-act" onClick={begin}>Probar otro recorrido <ArrowCounterClockwise size={19} aria-hidden="true" /></button></div>
      </>}
    </div>
  </Room>;
}
