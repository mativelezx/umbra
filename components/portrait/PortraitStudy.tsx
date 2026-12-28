'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowCounterClockwise, ArrowRight, ArrowUpRight, ArrowsSplit, ChatCircle, ListBullets, LockSimple, X } from '@phosphor-icons/react';
import { AskedQuestion, LocalQuestion, useLocalQuestion } from '@/components/demo/LocalQuestion';
import { CaseStudy } from '@/components/context/CaseStudy';
import { HistoryChoice } from '@/components/context/HistoryChoice';
import { Idea, IdeaOutside, ideaOrigin } from '@/components/context/Idea';
import { SourceList } from '@/components/context/SourceList';
import { SourceTags } from '@/components/context/SourceTags';
import { BrandMark } from '@/components/layout/BrandMark';
import { guidedReply, previewAsks, previewContext, previewRecords } from '@/lib/demo/portrait';
import { portraitLength, portraitStep, portraitTopics, portraitView } from '@/lib/onboarding/portrait';
import { readableAnswer } from '@/lib/profile/context';
import { portraitLinks, portraitLinkTitle } from '@/lib/profile/portrait-links';
import type { OnboardingAnswer, PersonalContext, PortraitView, ReflectionReview } from '@/types';
import { PortraitFrame } from './PortraitFrame';
import { PortraitCard } from './PortraitCard';
import { TopicIcon } from './TopicIcon';
import styles from './Portrait.module.css';

function PreviewChat({ context, enabled, onEnable }: { context: PersonalContext; enabled: boolean; onEnable: (value: boolean) => void }) {
  const [choice, setChoice] = useState<typeof previewAsks[number]['id']>('why');
  const { query, clear, submit } = useLocalQuestion();
  const ask = !query ? choice : query.topic === 'practice' ? 'try'
    : query.topic === 'why' || query.topic === 'other' ? query.topic : null;
  const response = ask ? guidedReply(context, ask, enabled) : null;
  const sources = context.sources.filter(record => response?.ids.includes(record.id));
  const open = enabled && context.interview !== 'dismissed';
  return <div className={styles.talk}>
    <h2 className="voice">Preguntale <b>por esa idea</b></h2>
    <p className={styles.guide}>Son respuestas preparadas a partir de lo que elegiste. El chat con IA funciona con una cuenta.</p>
    <HistoryChoice enabled={enabled} onChange={value => { clear(); onEnable(value); }} />
    {open && <div className={styles.chips} role="group" aria-label="Preguntas del ejemplo">
      {previewAsks.map(item => <button key={item.id} type="button" className="chip" aria-pressed={ask === item.id} onClick={() => { clear(); setChoice(item.id); }}>{item.text}</button>)}
    </div>}
    {open && <AskedQuestion query={query} match={previewAsks.find(item => item.id === ask)?.text} />}
    {response && <div className={styles.reply} aria-live="polite"><BrandMark />
      <div key={response.text}><p>{response.text}</p><SourceTags ids={sources.map(source => source.id)} sources={sources} /></div></div>}
    {sources.length > 0 && <details key={ask}><summary>Leer lo que contestaste</summary><SourceList sources={sources} /></details>}
    {open && <LocalQuestion submit={submit}
      hint="Preguntá por el origen de la idea, otra explicación o una forma de probarla." />}
  </div>;
}

function summary(answer: OnboardingAnswer | null, index: number) {
  if (!answer) return 'Sin escribir';
  if (answer.type === 'open_text') return answer.text;
  const source = previewRecords([...Array<null>(index).fill(null), { ...answer, context: undefined }])[0];
  return [source && readableAnswer(source), answer.context].filter(Boolean).join('. ');
}

const info = <>
  <p>Son ocho preguntas sobre distintas partes de tu vida. Podés volver, cambiar una elección o usar tus propias palabras.</p>
  <p>Esta versión funciona en tu dispositivo. Ninguna respuesta se envía a un servidor; las conservamos en esta pestaña mientras navegás para que no pierdas tu avance. Podés borrarlas cuando quieras desde «Mis respuestas».</p>
  <p>La devolución usa tres reglas. Relaciona deseos y tiempo, energía y vínculos, y tu primera prioridad con la frase que elegiste para tu presente. Cuando hay una aclaración, dejamos ese cruce afuera. Lo que escribís solo se ve al revisar tus respuestas.</p>
  <p>Con una cuenta, la IA también puede relacionar dos textos tuyos y dar otra explicación posible. El cuestionario de 30 frases se calcula aparte. Umbra no ofrece terapia ni diagnóstico.</p>
</>;

const RECORRIDO_STORAGE_KEY = 'umbra-recorrido-draft-v1';

interface SavedStudyState {
  index: number;
  answers: (OnboardingAnswer | null)[];
  drafts: Record<string, OnboardingAnswer>;
  reviews: ReflectionReview[];
  excluded: boolean;
  current: number;
  enabled: boolean;
}

function loadSavedStudy(): SavedStudyState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(RECORRIDO_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedStudyState>;
    if (!Array.isArray(parsed.answers)) return null;
    return {
      index: typeof parsed.index === 'number' && parsed.index >= 0 && parsed.index <= portraitLength + 1 ? parsed.index : 0,
      answers: parsed.answers,
      drafts: parsed.drafts && typeof parsed.drafts === 'object' ? parsed.drafts : {},
      reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
      excluded: Boolean(parsed.excluded),
      current: typeof parsed.current === 'number' && parsed.current >= 0 ? parsed.current : 0,
      enabled: parsed.enabled !== false,
    };
  } catch {
    return null;
  }
}

/** The interview without an account. Rules put two answers together; no
 * answer leaves this tab. Progress is kept in sessionStorage for this tab
 * until the person explicitly resets or closes it. */
export function PortraitStudy() {
  const [mode, setMode] = useState<'personal' | 'case'>('personal');
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<(OnboardingAnswer | null)[]>([]);
  const [drafts, setDrafts] = useState<Record<string, OnboardingAnswer>>({});
  const [live, setLive] = useState<PortraitView>();
  const [current, setCurrent] = useState(0);
  const [excluded, setExcluded] = useState(false);
  const [reviews, setReviews] = useState<ReflectionReview[]>([]);
  const [editing, setEditing] = useState(false);
  const [enabled, setEnabled] = useState(true);
  const [revision, setRevision] = useState(0);
  const [clearing, setClearing] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const book = useRef<HTMLDialogElement>(null);
  const records = previewRecords(answers);
  const links = portraitLinks(records);
  const review = excluded ? 'dismissed' : (reviews[current] ?? 'unreviewed');
  const context = previewContext(records, current, review);
  const question = portraitStep(index, answers[index - 1]);
  const result = index >= portraitLength;
  const chat = index > portraitLength;
  const retired = review === 'dismissed';
  const { how, sources } = ideaOrigin(context);
  const watch = useCallback((view: PortraitView) => setLive(view), []);

  // Restore saved progress after mount so SSR and initial client hydration match.
  useEffect(() => {
    const saved = loadSavedStudy();
    if (saved) {
      setIndex(saved.index);
      setAnswers(saved.answers);
      setDrafts(saved.drafts);
      setReviews(saved.reviews);
      setExcluded(saved.excluded);
      setCurrent(saved.current);
      setEnabled(saved.enabled);
      setRevision(value => value + 1);
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated || typeof window === 'undefined') return;
    try {
      if (answers.length === 0 && Object.keys(drafts).length === 0 && index === 0) {
        window.sessionStorage.removeItem(RECORRIDO_STORAGE_KEY);
      } else {
        window.sessionStorage.setItem(
          RECORRIDO_STORAGE_KEY,
          JSON.stringify({ index, answers, drafts, reviews, excluded, current, enabled }),
        );
      }
    } catch {
      // Ignore storage quota / private browsing errors.
    }
  }, [hydrated, index, answers, drafts, reviews, excluded, current, enabled]);

  const updateDraft = useCallback((questionId: string, draft: OnboardingAnswer | null) => {
    setDrafts(previous => {
      if (!draft) {
        if (!(questionId in previous)) return previous;
        const next = { ...previous };
        delete next[questionId];
        return next;
      }
      return { ...previous, [questionId]: draft };
    });
  }, []);

  function restart() {
    book.current?.close();
    try { window.sessionStorage.removeItem(RECORRIDO_STORAGE_KEY); } catch { /* ignore */ }
    setAnswers([]); setDrafts({}); setReviews([]); setExcluded(false); setCurrent(0); setEditing(false); setEnabled(true);
    setRevision(value => value + 1);
    setIndex(0);
  }
  function revise(i: number) {
    book.current?.close();
    setEditing(answers.length === portraitLength && i !== portraitLength);
    setIndex(i);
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
    setDrafts(previous => {
      if (!(question.id in previous)) return previous;
      const next = { ...previous };
      delete next[question.id];
      return next;
    });
    setAnswers(updated); setCurrent(0);
    setIndex(editing && !replaced ? portraitLength : index + 1);
    setEditing(false);
  }
  function decide(next: ReflectionReview) {
    if (next === 'dismissed' || excluded) { setExcluded(next === 'dismissed'); return; }
    setReviews(previous => { const updated = previous.slice(); updated[current] = next; return updated; });
  }

  if (mode === 'case') return <CaseStudy returnLink={<button type="button" onClick={() => setMode('personal')}>Volver a mi recorrido</button>} />;
  // The same light as in the chat of the app: on with the history, off without.
  const scene = !result ? { index, view: live?.question === question.id ? live : portraitView(question, answers[index]) }
    : chat ? { label: 'Chat de prueba', figure: 'talking' as const, history: enabled && !retired,
      title: enabled && !retired ? <>Te respondo <b>con tu historia.</b></> : <>Te respondo <b>solo a tu mensaje.</b></> }
      : retired ? { label: 'Tu recorrido', figure: 'history' as const, title: <>Tu historia quedó <b>afuera.</b></> }
        : context.reflection ? { label: 'Tu recorrido', figure: 'history' as const, history: true, title: <>Dos cosas que dijiste, <b>juntas.</b></>,
          extra: <ol className={styles.joined} key={current} aria-label="Respuestas usadas en esta idea">{sources.map(source => <li key={source.id}>
            <TopicIcon index={Number(source.id.slice(1)) - 1} /><span className="sr-only">{portraitTopics[Number(source.id.slice(1)) - 1]?.title}: </span>{readableAnswer(source)}</li>)}</ol> }
          : { label: 'Tu recorrido', figure: 'knowing' as const, history: true, title: <>Lo tuyo tiene <b>matices.</b></> };

  return <PortraitFrame {...scene} completed={answers.length} blanks={answers.flatMap((answer, i) => answer ? [] : [i])} onPick={revise} info={info}
    onBack={index || editing ? () => {
      if (editing) { setEditing(false); setIndex(portraitLength); }
      else if (index === portraitLength) revise(portraitLength - 1);
      else setIndex(index - 1);
    } : undefined}
    foot={<>
      <span><LockSimple size={17} aria-hidden="true" /> Solo en este dispositivo</span>
      {answers.length > 0 && <button type="button" onClick={() => book.current?.showModal()} aria-haspopup="dialog"><ListBullets size={18} aria-hidden="true" /> Mis respuestas</button>}
      {(index === 0 || result) && <button type="button" onClick={() => setMode('case')}>Ver el caso de Juli <ArrowUpRight size={16} aria-hidden="true" /></button>}
    </>}>
    {!result ? <PortraitCard key={revision + '-' + question.id} question={question} revision={answers[index] ?? drafts[question.id] ?? null} local
      onView={watch} onDraftChange={draft => updateDraft(question.id, draft)} last={index === portraitLength - 1} updating={editing} onSubmit={submit} onSkip={() => submit(null)} />
      : chat ? <PreviewChat context={context} enabled={enabled} onEnable={setEnabled} />
        : <div className={styles.idea}>
          {links.length > 1 && !retired && <div className={styles.chips} role="group" aria-label="Relaciones para explorar">
            {links.map((link, i) => <button key={link.sources[0]} type="button" className="chip" aria-pressed={current === i}
              onClick={() => setCurrent(i)}>{portraitLinkTitle(link, records)}</button>)}
          </div>}
          {context.reflection ? <>
            <div key={current + review.slice(0, 1)}>{retired ? <IdeaOutside onReview={decide} />
              : <Idea context={context} onReview={decide} quiet={links.length > 1}><p className={styles.how}><ArrowsSplit size={19} aria-hidden="true" /> {how}</p></Idea>}</div>
            <div className="acts"><button type="button" className={retired ? 'quiet-act' : 'act'} onClick={() => setIndex(portraitLength + 1)}>
              Seguir en el chat <ChatCircle size={20} aria-hidden="true" /></button></div>
          </> : <>
            <h2 className="voice">Hay matices que necesitan <b>tus palabras.</b></h2>
            <p className={styles.guide}>En este recorrido, las reglas no interpretan tus textos ni completan lo que falta. Podés volver a leerlos sin cambiar nada.</p>
            <p className={styles.guide}>Una pregunta para vos: ¿qué hacés con facilidad cuando estás con alguien y te cuesta hacer a solas, o al revés?</p>
            <div className="acts"><button type="button" className="act" onClick={() => book.current?.showModal()}>Revisar lo que contesté <ArrowRight size={20} aria-hidden="true" /></button></div>
          </>}
        </div>}

    <dialog className="window" ref={book} aria-label="Mis respuestas" onClose={() => setClearing(false)}>
      <header><h2>Mis respuestas</h2>
        <button type="button" aria-label="Cerrar respuestas" onClick={() => book.current?.close()}><X size={20} /></button></header>
      <p className={styles.guide}>Tocá un tema para cambiarlo. Si volvés sin guardar, queda como estaba.</p>
      <div className={styles.directory}>{answers.map((answer, i) =>
        <button type="button" key={i} data-blank={!answer || undefined} onClick={() => revise(i)}>
          <TopicIcon index={i} />
          <span><strong>{portraitTopics[i].title}</strong>{summary(answer, i)}</span>
          <ArrowRight size={19} aria-hidden="true" />
        </button>)}</div>
      {clearing ? <div className={styles.clear} role="group" aria-label="Confirmar borrado">
        <p role="status">Se borran {answers.length === 1 ? 'esta respuesta' : `estas ${answers.length} respuestas`}. No hay otra copia.</p>
        <div className="acts"><button type="button" className="act" autoFocus onClick={restart}>Borrar y empezar</button>
          <button type="button" className="quiet-act" onClick={() => setClearing(false)}>Volver</button></div>
      </div> : <button type="button" className="text-act" onClick={() => setClearing(true)}><ArrowCounterClockwise size={18} aria-hidden="true" /> Empezar de nuevo</button>}
    </dialog>
  </PortraitFrame>;
}
