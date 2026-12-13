'use client';

import { useRef, useState, type ReactNode } from 'react';
import { ArrowRight, ArrowUpRight, CaretDown, ChatCircle, List, LockSimple, X } from '@phosphor-icons/react';
import { LocalQuestion, useLocalQuestion } from '@/components/demo/LocalQuestion';
import { CaseStudy } from '@/components/context/CaseStudy';
import { ReflectionCard } from '@/components/context/ReflectionCard';
import { SourceList } from '@/components/context/SourceList';
import { BrandMark } from '@/components/layout/BrandMark';
import { guidedReply, previewAsks, previewContext, previewRecords } from '@/lib/demo/portrait';
import { portraitIllustration, portraitLength, portraitStep, portraitTopics } from '@/lib/onboarding/portrait';
import { portraitLinks, portraitLinkTitle } from '@/lib/profile/portrait-links';
import type { OnboardingAnswer, PersonalContext, ReflectionReview } from '@/types';
import { PortraitFrame } from './PortraitFrame';
import { PortraitCard } from './PortraitCard';
import { Plate } from './Plate';
import styles from './Portrait.module.css';

function PreviewChat({ context }: { context: PersonalContext }) {
  const [enabled, setEnabled] = useState(true);
  const [choice, setChoice] = useState<typeof previewAsks[number]['id']>('why');
  const { query, clear, submit } = useLocalQuestion();
  const ask = !query ? choice : query.topic === 'practice' ? 'try'
    : query.topic === 'why' || query.topic === 'other' ? query.topic : null;
  const response = ask ? guidedReply(context, ask, enabled) : null;
  const sources = context.sources.filter(record => response?.ids.includes(record.id));
  return <div className={styles.previewChat}>
    <h2 className={styles.heading}>Seguir la conversación</h2>
    <p className={styles.guide}>Este ejemplo busca entre respuestas preparadas según tus elecciones. El chat con IA requiere una cuenta.</p>
    <label className={styles.use}><input type="checkbox" checked={enabled} onChange={event => { clear(); setEnabled(event.currentTarget.checked); }} /> Usar contexto</label>
    {enabled && context.interview !== 'dismissed' && <div className={styles.prompts} role="group" aria-label="Preguntas del ejemplo">
      {previewAsks.map(item => <button key={item.id} type="button" aria-pressed={ask === item.id} onClick={() => { clear(); setChoice(item.id); }}>{item.text}</button>)}
    </div>}
    {enabled && context.interview !== 'dismissed' && <LocalQuestion query={query} submit={submit}
      match={previewAsks.find(item => item.id === ask)?.text}
      hint="Preguntá por el origen de la idea, otra explicación o una forma de probarla." />}
    {response && <div className={styles.reply} aria-live="polite"><BrandMark /><p key={response.text}>{response.text}</p></div>}
    {sources.length > 0 && <details className={styles.proof} key={ask}><summary>¿En qué se basó? <CaretDown size={17} /></summary>
      <SourceList sources={sources} /></details>}
  </div>;
}

const topics = portraitTopics.map(item => item.title);
function summary(answer: OnboardingAnswer | null, index: number) {
  if (!answer) return 'Sin escribir';
  if (answer.type === 'open_text') return answer.text;
  const source = previewRecords([...Array<null>(index).fill(null), { ...answer, context: undefined }])[0];
  return [source?.answer.replace(/"/g, '').replaceAll(' > ', ' → '), answer.context].filter(Boolean).join(' · ');
}

const info = <>
  <p>Son ocho preguntas sobre distintas partes de tu vida. Podés volver, cambiar una elección o usar tus propias palabras.</p>
  <p>Esta versión funciona en tu dispositivo. Ninguna respuesta se envía ni se guarda al cerrar o recargar. Podés borrar todo con «Reiniciar recorrido».</p>
  <p>La devolución usa tres reglas. Relaciona deseos y tiempo, energía y vínculos, y tu primera prioridad con la frase que elegiste para tu presente. Cuando hay una aclaración, dejamos ese cruce afuera. Lo que escribís solo se ve al revisar tus respuestas.</p>
  <p>Con una cuenta, el análisis de IA también puede relacionar dos textos tuyos y dar una explicación alternativa. El cuestionario de 30 frases se calcula aparte. Umbra no ofrece terapia ni diagnóstico.</p>
</>;

export function PortraitStudy({ home }: { home?: ReactNode }) {
  const [mode, setMode] = useState<'personal' | 'case'>('personal');
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<(OnboardingAnswer | null)[]>([]);
  const [choice, setChoice] = useState<number>();
  const [plate, setPlate] = useState<number>();
  const [current, setCurrent] = useState(0);
  const [excluded, setExcluded] = useState(false);
  const [reviews, setReviews] = useState<ReflectionReview[]>([]);
  const [editing, setEditing] = useState(false);
  const [revision, setRevision] = useState(0);
  const book = useRef<HTMLDialogElement>(null);
  const records = previewRecords(answers);
  const links = portraitLinks(records);
  const review = excluded ? 'dismissed' : (reviews[current] ?? 'unreviewed');
  const context = previewContext(records, current, review);
  const question = portraitStep(index, answers[index - 1]);
  const result = index >= portraitLength;
  const chat = index > portraitLength;
  const picture = choice === undefined ? portraitIllustration(answers[index]) : plate;
  const retired = review === 'dismissed';
  const linked = result && !chat && !retired ? context.reflection?.sources.map(id => Number(id.slice(1)) - 1) : undefined;
  const cover = linked ? portraitTopics[linked[0]].plate : 0;
  const companion = linked ? portraitTopics[linked[1]].plate : undefined;

  function go(to: number) {
    setIndex(to); setChoice(undefined); setPlate(undefined);
  }
  function restart() {
    setAnswers([]); setReviews([]); setExcluded(false); setCurrent(0); setEditing(false);
    setRevision(value => value + 1);
    go(0);
  }
  function revise(i: number) {
    book.current?.close();
    setEditing(answers.length === portraitLength && i !== portraitLength);
    go(i);
  }
  function submit(answer: OnboardingAnswer | null) {
    const updated = answers.slice();
    updated[index] = answer;
    // A different picture can change the closing question. Never present a
    // previous free response as if the person wrote it for the new prompt.
    const replaced = index === 6 && updated.length === portraitLength &&
      portraitStep(7, answer).prompt !== portraitStep(7, answers[6]).prompt;
    if (replaced) updated.pop();
    const nextLinks = portraitLinks(previewRecords(updated));
    setReviews(nextLinks.map(link => {
      const old = links.findIndex(prior => prior.sources.join('/') === link.sources.join('/'));
      const changed = link.sources.includes(`R${index + 1}`) && summary(answers[index], index) !== summary(answer, index);
      return changed ? 'unreviewed' : (reviews[old] ?? 'unreviewed');
    }));
    setAnswers(updated); setCurrent(0);
    go(editing && !replaced ? portraitLength : index + 1);
    setEditing(false);
  }

  if (mode === 'case') return <CaseStudy returnLink={<button type="button" onClick={() => setMode('personal')}>Volver a mi recorrido</button>} />;
  return <PortraitFrame index={index} completed={answers.length}
    illustration={chat ? 1 : result ? (retired ? 4 : cover) : picture}
    paired={companion} referenceIndexes={linked} selection={choice} onPick={revise} status="Sin cuenta" home={home}
    onReset={restart}
    label={chat ? 'Chat de prueba' : result ? 'Tu recorrido' : undefined}
    onBack={index || editing ? () => {
      if (editing) { setEditing(false); go(portraitLength); }
      else if (index === portraitLength) revise(portraitLength - 1);
      else go(index - 1);
    } : undefined}
    info={info}
    extra={<>
      <span><LockSimple size={15} /> Solo en este dispositivo</span>
      {answers.length > 0 && <button type="button" onClick={() => book.current?.showModal()} aria-haspopup="dialog"><List size={17} /> Mis respuestas</button>}
    </>}
    support={(index === 0 || result) && <button type="button" className={styles.caseLink} onClick={() => setMode('case')}>Caso de Juli con cuestionario <ArrowUpRight size={15} /></button>}>
    {!result ? <PortraitCard key={revision + '-' + question.id} question={question} revision={answers[index]} local
      onInteract={(count, art) => { setChoice(count); setPlate(art); }} last={index === portraitLength - 1} updating={editing}
      onSubmit={submit} onSkip={() => submit(null)} />
      : chat ? <PreviewChat context={context} /> : <>
        {links.length > 1 && !retired && <div className={styles.tabs} role="group" aria-label="Relaciones para explorar">
          {links.map((link, i) => <button key={link.sources[0]} type="button" aria-pressed={current === i}
            onClick={() => setCurrent(i)}>{portraitLinkTitle(link, records)}</button>)}
        </div>}
        {context.reflection ? <>
          <div key={current} className={styles.readout}>
            <ReflectionCard context={context} onReview={next => {
              if (next === 'dismissed' || excluded) {
                setExcluded(next === 'dismissed');
                return;
              }
              setReviews(previous => {
                const updated = previous.slice(); updated[current] = next; return updated;
              });
            }} example compact={links.length > 1 && !retired} />
          </div>
          <button type="button" className={styles.primary} onClick={() => go(portraitLength + 1)}>
            Seguir en el chat <ChatCircle size={19} />
          </button>
        </> : <>
          {excluded && <button type="button" className={styles.quiet} onClick={() => setExcluded(false)}>Volver a incluir la entrevista</button>}
          <h2 className={styles.heading}>Hay matices que necesitan tus palabras.</h2>
          <p className={styles.guide}>En este recorrido, las reglas no interpretan tus textos ni completan lo que falta. Podés volver a leerlos sin cambiar nada.</p>
          <p className={styles.guide}>Una pregunta para vos. ¿Qué hacés con facilidad cuando estás con alguien y te cuesta hacer a solas, o al revés?</p>
          <div className={styles.actions}><button type="button" className={styles.primary} onClick={() => book.current?.showModal()}>Revisar lo que contesté <ArrowRight size={18} /></button></div>
        </>}
      </>}

    <dialog className={styles.modal} ref={book} aria-label="Mis respuestas">
      <div className={styles.dialogHeader}>
        <h2>Mis respuestas</h2><button type="button" aria-label="Cerrar respuestas" onClick={() => book.current?.close()}><X size={19} /></button>
      </div>
      <p>Elegí un tema para revisarlo. Si volvés sin guardar, conservás la respuesta anterior.</p>
      <div className={styles.directory}>{answers.map((answer, i) =>
        <button type="button" key={i} onClick={() => revise(i)}>
          <Plate number={portraitTopics[i].plate} />
          <span><strong>{topics[i]}</strong>{summary(answer, i)}</span>
          <ArrowRight size={17} />
        </button>)}</div>
    </dialog>
  </PortraitFrame>;
}
