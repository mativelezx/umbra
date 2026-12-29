'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { WarningCircle } from '@phosphor-icons/react';
import { SupportLines } from '@/components/chat/SupportLines';
import { PortraitCard } from '@/components/portrait/PortraitCard';
import { PortraitFrame } from '@/components/portrait/PortraitFrame';
import { quotaResetPhrase } from '@/lib/chat/quota';
import { matchesQuestion } from '@/lib/onboarding/answer';
import { comparison } from '@/lib/onboarding/contrast';
import { isPortraitQuestion, portraitIndex, portraitLength, portraitStep, portraitView } from '@/lib/onboarding/portrait';
import { useOnboardingStore } from '@/lib/store/onboarding-store';
import type { FigureName, InteractionType, OnboardingAnswer, OnboardingNextResponse, OnboardingTurn, PortraitView, StepName } from '@/types';
import { QuestionCard } from './QuestionCard';
import { SupportHelp } from './SupportHelp';
import { WritingSources } from './WritingSources';
import styles from './Onboarding.module.css';

const DEFAULT_MAX_TURNS = portraitLength;

interface DynamicFlowProps {
  initialAnswers?: OnboardingAnswer[];
  onComplete: (profileId: string) => void;
  /**
   * If provided, the flow resumes an existing (usually just-seeded)
   * onboarding_session instead of creating a fresh one. Used by the
   * ChatGPT seed entry to pipe the seeded working_profile into the
   * normal conductor flow for refinement turns.
   */
  seededSessionId?: string;
  /** Return to mode selection from the first question without losing session state. */
  onBackToModes?: () => void;
}

const DEMO_DRAFT_KEY = 'umbra-demo-onboarding-v1';

function draftStorageKey(ownerId: string | null) {
  return `umbra-onboarding-drafts-${ownerId ?? 'demo'}`;
}

function readDraftMap(ownerId: string | null): Record<string, OnboardingAnswer> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.sessionStorage.getItem(draftStorageKey(ownerId));
    const parsed = raw ? (JSON.parse(raw) as unknown) : null;
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, OnboardingAnswer>) : {};
  } catch {
    return {};
  }
}

function writeDraftMap(ownerId: string | null, drafts: Record<string, OnboardingAnswer>) {
  if (typeof window === 'undefined') return;
  try {
    if (Object.keys(drafts).length === 0) {
      window.sessionStorage.removeItem(draftStorageKey(ownerId));
    } else {
      window.sessionStorage.setItem(draftStorageKey(ownerId), JSON.stringify(drafts));
    }
  } catch {
    // Ignore storage quota / private mode failures.
  }
}

function clearDraftStorage(ownerId: string | null) {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(draftStorageKey(ownerId));
    window.sessionStorage.removeItem(DEMO_DRAFT_KEY);
  } catch {
    // Ignore storage failures.
  }
}

type FlowError =
  | { kind: 'rate_limited' }
  | { kind: 'crisis' }
  | { kind: 'review_unavailable' }
  | { kind: 'consent' }
  | { kind: 'generic'; message: string; retry?: 'analysis' | 'undo' };

export function DynamicFlow({ onComplete, seededSessionId, onBackToModes, initialAnswers }: DynamicFlowProps) {
  const [currentQuestion, setCurrentQuestion] = useState<OnboardingTurn['question'] | null>(null);
  const [revision, setRevision] = useState<OnboardingAnswer | null>(null);
  // An optional reminder while comparing. Never persist this on-device.
  const [episode, setEpisode] = useState('');
  const [view, setView] = useState<PortraitView | null>(null);
  const [thinking, setThinking] = useState(false);
  const [turnNumber, setTurnNumber] = useState(1);
  const [maxTurns, setMaxTurns] = useState(seededSessionId ? 3 : DEFAULT_MAX_TURNS);
  const [synthesizing, setSynthesizing] = useState(false);
  const [error, setError] = useState<FlowError | null>(null);
  const bootstrapped = useRef(false);
  const demoStep = useRef(0);
  const demoAnswers = useRef<OnboardingAnswer[]>([]);
  const mounted = useRef(true);
  const owner = useOnboardingStore(state => state.ownerId);
  const ownerAtMount = useRef(owner);
  const draftsRef = useRef<Record<string, OnboardingAnswer>>(readDraftMap(owner));
  const isCurrentFlow = useCallback(() => mounted.current
    && useOnboardingStore.getState().ownerId === ownerAtMount.current, []);

  const saveDraft = useCallback((questionId: string, draft: OnboardingAnswer | null) => {
    if (draft) {
      draftsRef.current = { ...draftsRef.current, [questionId]: draft };
    } else if (questionId in draftsRef.current) {
      const next = { ...draftsRef.current };
      delete next[questionId];
      draftsRef.current = next;
    }
    writeDraftMap(ownerAtMount.current, draftsRef.current);
  }, []);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  const isDemo = process.env.NEXT_PUBLIC_DEMO_MODE === 'true';

  const synthesizeAndComplete = useCallback(async () => {
    const api = useOnboardingStore.getState();
    const sessionId = api.sessionId;
    if (!sessionId || !isCurrentFlow()) return;
    setSynthesizing(true);
    setError(null);
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'dynamic', sessionId }),
      });
      const data = await res.json().catch(() => ({ ok: false, error: 'server_unavailable' }));
      if (!isCurrentFlow() || useOnboardingStore.getState().sessionId !== sessionId) return;
      if (!res.ok || !data.ok || !data.data?.profileId) {
        setError(data.error === 'rate_limited' ? { kind: 'rate_limited' } : {
          kind: 'generic', message: data.error ?? 'analyze_failed', retry: 'analysis',
        });
        return;
      }
      draftsRef.current = {};
      clearDraftStorage(ownerAtMount.current);
      api.clearSession();
      onComplete(data.data.profileId);
    } catch {
      if (isCurrentFlow()) setError({ kind: 'generic', message: 'analyze_network', retry: 'analysis' });
    } finally {
      if (isCurrentFlow()) setSynthesizing(false);
    }
  }, [onComplete, isCurrentFlow]);

  // A retry first asks the server for the current card. If the last reply
  // was saved but the connection was lost, we resume without duplicating it.
  const fetchNext = useCallback(async (previousAnswer: OnboardingAnswer | null) => {
    setError(null);
    setThinking(true);
    const sessionId = useOnboardingStore.getState().sessionId;
    try {
      const res = await fetch('/api/onboarding/next', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, previousAnswer }),
      });
      const data = await res.json().catch(() => ({ ok: false, error: 'server_unavailable' }));
      const api = useOnboardingStore.getState();
      if (!isCurrentFlow() || api.sessionId !== sessionId) return;
      if (!res.ok || !data.ok) {
        const code = data.error ?? 'generic';
        if (code === 'rate_limited') setError({ kind: 'rate_limited' });
        else if (code === 'crisis' && data.severity === 'classifier_error') {
          setError({ kind: 'review_unavailable' });
        } else if (code === 'crisis' || code === 'session_closed') {
          draftsRef.current = {};
          clearDraftStorage(ownerAtMount.current);
          api.reset();
          setEpisode('');
          setCurrentQuestion(null);
          setRevision(null);
          setError(code === 'crisis' ? { kind: 'crisis' } : { kind: 'generic', message: code });
        } else if (code === 'consent_required') setError({ kind: 'consent' });
        else setError({ kind: 'generic', message: code });
        return;
      }
      const envelope = data.data as OnboardingNextResponse;
      if (!envelope?.sessionId || !envelope.turn?.question) throw new Error('empty_response');
      api.startSession(envelope.sessionId);
      if (previousAnswer) {
        saveDraft(previousAnswer.questionId, null);
      }
      if (envelope.done) {
        setEpisode('');
        setCurrentQuestion(null);
        setRevision(null);
        await synthesizeAndComplete();
        return;
      }
      const nextQuestion = envelope.turn.question;
      const example = !seededSessionId && envelope.maxTurns === portraitLength
        ? initialAnswers?.find(answer => matchesQuestion(nextQuestion, answer)) : null;
      const savedDraft = draftsRef.current[nextQuestion.id] ?? example ?? null;
      setRevision(prior => (prior?.questionId === nextQuestion.id ? prior : savedDraft));
      if (nextQuestion.id === comparison.id && previousAnswer?.type === 'open_text') {
        setEpisode(previousAnswer.text);
      } else if (!nextQuestion.id.startsWith('umbra-')) {
        setEpisode('');
      }
      setCurrentQuestion(nextQuestion);
      setTurnNumber(envelope.turnNumber);
      setMaxTurns(envelope.maxTurns ?? DEFAULT_MAX_TURNS);
    } catch {
      if (isCurrentFlow()) setError({ kind: 'generic', message: 'network' });
    } finally {
      if (isCurrentFlow()) setThinking(false);
    }
  }, [isCurrentFlow, saveDraft, synthesizeAndComplete, initialAnswers, seededSessionId]);

  const showDemoStep = useCallback((index: number) => {
    const step = portraitStep(index, demoAnswers.current[index - 1], !!seededSessionId);
    demoStep.current = index;
    setRevision(demoAnswers.current[index] ?? draftsRef.current[step.id] ?? null);
    setCurrentQuestion(step);
    setTurnNumber(index + 1);
    if (typeof window !== 'undefined') {
      try {
        window.sessionStorage.setItem(
          DEMO_DRAFT_KEY,
          JSON.stringify({ seeded: !!seededSessionId, step: index, answers: demoAnswers.current }),
        );
      } catch {
        // Ignore storage failures.
      }
    }
  }, [seededSessionId]);

  const undoLastTurn = useCallback(async () => {
    if (turnNumber <= 1 || !currentQuestion) return;
    if (isDemo) {
      showDemoStep(demoStep.current - 1);
      return;
    }
    const sessionId = useOnboardingStore.getState().sessionId;
    if (!sessionId) return;
    setThinking(true);
    setError(null);
    try {
      const res = await fetch('/api/onboarding/undo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, questionId: currentQuestion.id }),
      });
      const data = await res.json();
      if (!isCurrentFlow() || useOnboardingStore.getState().sessionId !== sessionId) return;
      if (!res.ok || !data.ok || data.data?.sessionId !== sessionId || !data.data?.turn?.question) {
        setError({ kind: 'generic', message: data.error ?? 'undo_failed', retry: res.status === 409 ? undefined : 'undo' });
        return;
      }
      setRevision(data.data.previousAnswer);
      setCurrentQuestion(data.data.turn.question);
      setTurnNumber(data.data.turnNumber);
    } catch {
      if (isCurrentFlow()) setError({ kind: 'generic', message: 'undo_network', retry: 'undo' });
    } finally {
      if (isCurrentFlow()) setThinking(false);
    }
  }, [isDemo, isCurrentFlow, currentQuestion, turnNumber, showDemoStep]);

  useEffect(() => {
    if (bootstrapped.current) return;
    bootstrapped.current = true;
    if (isDemo) {
      const limit = seededSessionId ? 3 : portraitLength;
      setMaxTurns(limit);
      let startAt = 0;
      if (typeof window !== 'undefined') {
        try {
          const saved = JSON.parse(window.sessionStorage.getItem(DEMO_DRAFT_KEY) ?? 'null') as {
            seeded?: boolean;
            step?: number;
            answers?: OnboardingAnswer[];
          } | null;
          if (saved && saved.seeded === !!seededSessionId && Array.isArray(saved.answers)) {
            demoAnswers.current = saved.answers;
            if (typeof saved.step === 'number' && saved.step >= 0 && saved.step < limit) {
              startAt = saved.step;
            }
          }
        } catch {
          // Ignore malformed saved state.
        }
      }
      showDemoStep(startAt);
      return;
    }
    if (seededSessionId) useOnboardingStore.getState().startSession(seededSessionId);
    void fetchNext(null);
  }, [fetchNext, isDemo, seededSessionId, showDemoStep]);

  function handleAnswer(answer: OnboardingAnswer) {
    if (thinking || synthesizing) return;
    if (!isDemo) { void fetchNext(answer); return; }
    saveDraft(answer.questionId, null);
    if (demoStep.current === 6 && demoAnswers.current[7] &&
        portraitStep(7, demoAnswers.current[6]).prompt !== portraitStep(7, answer).prompt) demoAnswers.current.length = 7;
    demoAnswers.current[demoStep.current] = answer;
    if (demoStep.current + 1 >= maxTurns) {
      draftsRef.current = {};
      clearDraftStorage(ownerAtMount.current);
      onComplete('demo-profile-0000-0000-000000000001');
    } else {
      showDemoStep(demoStep.current + 1);
    }
  }

  // Hide the previous account's input while the keyed page remounts.
  if (!isDemo && owner !== ownerAtMount.current) return <p role="status">Cambiando de cuenta…</p>;

  const portrait = isPortraitQuestion(currentQuestion);
  // Three questions follow a text from another AI, also when it is resumed.
  // Its wait and the older interviews keep the longer explanation: the five
  // rows describe eight answers and would not be true there.
  const imported = !!seededSessionId || maxTurns === 3;
  const step: StepName | undefined = synthesizing ? imported ? undefined : 'analysis'
    : !portrait && currentQuestion ? undefined : imported ? 'imported' : 'interview';
  const frame = {
    total: maxTurns, busy: thinking, step,
    info: <WritingSources demo={isDemo && !step} portrait={portrait || !currentQuestion} />,
    foot: <>
      <span>{initialAnswers ? 'Caso de Mati · Podés editar cada respuesta antes de continuar.' : isDemo ? 'Ejemplo local: el resultado es ficticio.' : 'Podés volver a la pregunta anterior antes de terminar.'}</span>
      <SupportHelp />
    </>,
  };

  if (error?.kind === 'crisis') return <PortraitFrame {...frame} step={undefined} label="Pausa" figure="pausing" title={<>Hagamos <b>una pausa.</b></>}>
    <div role="alert">
      <h2 className={`voice ${styles.title}`}>Hagamos una pausa</h2>
      <p className={styles.lead}>La revisión automática encontró algo que podría necesitar atención y detuvo el recorrido. Puede equivocarse. Si necesitás ayuda, llamá a uno de estos servicios.</p>
    </div>
    <div className={styles.after}><SupportLines /></div>
    <div className="acts"><button type="button" className="quiet-act" onClick={() => void fetchNext(null)}>Empezar de nuevo</button></div>
  </PortraitFrame>;

  const notice = error && <ErrorBanner error={error} onRetry={() => {
    if (error.kind === 'generic' && error.retry === 'analysis') void synthesizeAndComplete();
    else if (error.kind === 'generic' && error.retry === 'undo') void undoLastTurn();
    else void fetchNext(null);
  }} />;

  if (!currentQuestion) return <PortraitFrame {...frame} {...(synthesizing
    ? { label: 'Tu lectura', figure: 'reading', history: true, title: <>Estamos leyendo lo que <b>contaste.</b></>, completed: maxTurns }
    : { label: 'Entrevista', title: seededSessionId ? <>Tres preguntas para <b>corregirlo.</b></> : <>Contame <b>de vos.</b></> })}>
    {notice ?? (synthesizing
      ? <Wait title="Estamos uniendo todo lo que contaste…">Cuando termine el análisis, vas a poder elegir si sumás el cuestionario.</Wait>
      : <Wait title="Preparando tu pregunta…" />)}
  </PortraitFrame>;

  const undo = turnNumber > 1 ? undoLastTurn : onBackToModes;
  if (portrait) return <PortraitFrame {...frame} index={portraitIndex(currentQuestion)} number={turnNumber} onBack={undo}
    view={view?.question === currentQuestion.id ? view : portraitView(currentQuestion, revision)}>
    {notice}
    <PortraitCard
      key={currentQuestion.id}
      question={currentQuestion}
      revision={revision}
      onView={setView}
      onDraftChange={draft => saveDraft(currentQuestion.id, draft)}
      submitting={thinking}
      onSubmit={handleAnswer}
    />
  </PortraitFrame>;

  return <PortraitFrame {...frame} number={turnNumber} atMost={!isDemo} onBack={undo} figure={olderFigures[currentQuestion.type]}
    title={<>Contalo <b>a tu manera.</b></>}>
    {notice}
    {episode && currentQuestion.id.startsWith('umbra-') && <details key={currentQuestion.id} className={styles.episode}>
      <summary>Volver a leer la primera situación</summary>
      <p>{episode}</p>
    </details>}
    <QuestionCard question={currentQuestion} revision={revision} onSubmit={handleAnswer} submitting={thinking} />
  </PortraitFrame>;
}

/** Interviews that began before the eight topics show what there is to do. */
const olderFigures: Record<InteractionType, FigureName> = {
  open_text: 'writing', multi_choice: 'deciding', scenario: 'imagining', ranking: 'walking', polarity: 'changing', metaphor: 'placing',
};

function Wait({ title, children }: { title: string; children?: ReactNode }) {
  return <div role="status" className={styles.wait}>
    <span className="spinner" aria-hidden="true" />
    <h2 className="voice">{title}</h2>
    {children && <p>{children}</p>}
  </div>;
}

function ErrorBanner({ error, onRetry }: { error: Exclude<FlowError, { kind: 'crisis' }>; onRetry: () => void }) {
  const alert = useRef<HTMLDivElement>(null);
  useEffect(() => {
    alert.current?.scrollIntoView?.({ block: 'nearest' });
  }, [error]);
  const expired = error.kind === 'generic' && error.message === 'session_expired';
  const message = expired ? 'Tu sesión venció. Volvé a entrar para seguir. Si escribiste algo recién, copialo antes de salir.'
    : error.kind === 'rate_limited' ? `Llegaste al límite de uso de hoy. Se renueva ${quotaResetPhrase()}.`
    : error.kind === 'consent' ? 'Necesitamos que aceptes los términos antes de empezar.'
    : error.kind === 'generic' && error.message === 'question_changed'
      ? 'Esta pregunta ya cambió. Copiá tu texto si lo necesitás y retomá el recorrido para ver la pregunta vigente.'
    : error.kind === 'generic' && error.message === 'session_closed' ? 'Este recorrido ya se cerró. Podés empezar uno nuevo.'
    : 'No pudimos completar este paso. Tus respuestas siguen acá. Comprobá la conexión y reintentá.';
  return <div role="alert" ref={alert} className={`notice ${styles.trouble}`}>
    <WarningCircle size={23} weight="fill" aria-hidden="true" />
    {error.kind === 'review_unavailable' ? <div>
      <h3>No pudimos revisar tu respuesta</h3>
      <p>El servicio de revisión falló. Tu respuesta sigue en esta pantalla y el recorrido quedó en pausa. Cuando quieras volver a intentarlo, tocá «Continuar».</p>
      <p><Link href="/cuestionario" target="_blank" rel="noreferrer">Abrir el cuestionario sin IA en otra pestaña</Link></p>
      <p>Si necesitás ayuda ahora, abrí «Recursos de apoyo», al pie.</p>
    </div> : <div>
      <p>{message}</p>
      {expired ? <Link className="quiet-act" href="/login?redirectedFrom=/onboarding">Volver a entrar</Link>
        : error.kind === 'generic' && <button type="button" className="quiet-act" onClick={onRetry}>Reintentar</button>}
    </div>}
  </div>;
}
