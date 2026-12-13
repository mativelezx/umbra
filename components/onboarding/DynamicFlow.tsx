'use client';

import Link from 'next/link';
import { ProgressCount } from '@/components/motion/ProgressCount';

import { AnalysisFilm } from './AnalysisFilm';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { DisclaimerCard } from '@/components/onboarding/DisclaimerCard';
import { WritingSources } from './WritingSources';
import { QuestionCard } from './QuestionCard';
import { comparison } from '@/lib/onboarding/contrast';
import { ThinkingIndicator } from './ThinkingIndicator';
import { useOnboardingStore } from '@/lib/store/onboarding-store';
import { PortraitFrame } from '@/components/portrait/PortraitFrame';
import { PortraitCard } from '@/components/portrait/PortraitCard';
import { isPortraitQuestion, portraitIllustration, portraitIndex, portraitLength, portraitStep } from '@/lib/onboarding/portrait';
import { WritingRoom } from './WritingRoom';
import type {
  OnboardingAnswer,
  OnboardingNextResponse,
  OnboardingTurn,
} from '@/types';

const DEFAULT_MAX_TURNS = portraitLength;
const plates = ['laguna', 'lechuza', 'salto', 'libro', 'lechuza', 'laguna', 'salto', 'libro'] as const;

interface DynamicFlowProps {
  onComplete: (profileId: string) => void;
  /**
   * If provided, the flow resumes an existing (usually just-seeded)
   * onboarding_session instead of creating a fresh one. Used by the
   * ChatGPT seed entry to pipe the seeded working_profile into the
   * normal conductor flow for refinement turns.
   */
  seededSessionId?: string;
}

type FlowError =
  | { kind: 'rate_limited' }
  | { kind: 'crisis' }
  | { kind: 'review_unavailable' }
  | { kind: 'consent' }
  | { kind: 'generic'; message: string; retry?: 'analysis' | 'undo' };

export function DynamicFlow({ onComplete, seededSessionId }: DynamicFlowProps) {
  const [currentQuestion, setCurrentQuestion] = useState<OnboardingTurn['question'] | null>(null);
  const [revision, setRevision] = useState<OnboardingAnswer | null>(null);
  // An optional reminder while comparing. Never persist this on-device.
  const [episode, setEpisode] = useState('');
  const [visual, setVisual] = useState<{ id: string; count: number; art?: number } | null>(null);
  useEffect(() => setVisual(null), [currentQuestion?.id]);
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
  const isCurrentFlow = useCallback(() => mounted.current
    && useOnboardingStore.getState().ownerId === ownerAtMount.current, []);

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
      api.reset();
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
      if (envelope.done) {
        setEpisode('');
        setCurrentQuestion(null);
        setRevision(null);
        await synthesizeAndComplete();
        return;
      }
      setRevision(prior => prior?.questionId === envelope.turn.question.id ? prior : null);
      if (envelope.turn.question.id === comparison.id && previousAnswer?.type === 'open_text') {
        setEpisode(previousAnswer.text);
      } else if (!envelope.turn.question.id.startsWith('umbra-')) {
        setEpisode('');
      }
      setCurrentQuestion(envelope.turn.question);
      setTurnNumber(envelope.turnNumber);
      setMaxTurns(envelope.maxTurns ?? DEFAULT_MAX_TURNS);
    } catch {
      if (isCurrentFlow()) setError({ kind: 'generic', message: 'network' });
    } finally {
      if (isCurrentFlow()) setThinking(false);
    }
  }, [isCurrentFlow, synthesizeAndComplete]);

  const showDemoStep = useCallback((index: number) => {
    const step = portraitStep(index, demoAnswers.current[index - 1], !!seededSessionId);
    demoStep.current = index;
    setRevision(demoAnswers.current[index] ?? null);
    setCurrentQuestion(step);
    setTurnNumber(index + 1);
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
      setMaxTurns(seededSessionId ? 3 : portraitLength);
      showDemoStep(0);
      return;
    }
    if (seededSessionId) useOnboardingStore.getState().startSession(seededSessionId);
    void fetchNext(null);
  }, [fetchNext, isDemo, seededSessionId, showDemoStep]);

  function handleAnswer(answer: OnboardingAnswer) {
    if (thinking || synthesizing) return;
    if (!isDemo) { void fetchNext(answer); return; }
    if (demoStep.current === 6 && demoAnswers.current[7] &&
        portraitStep(7, demoAnswers.current[6]).prompt !== portraitStep(7, answer).prompt) demoAnswers.current.length = 7;
    demoAnswers.current[demoStep.current] = answer;
    if (demoStep.current + 1 >= maxTurns) onComplete('demo-profile-0000-0000-000000000001');
    else showDemoStep(demoStep.current + 1);
  }

  // Hide the previous account's input while the keyed page remounts.
  if (!isDemo && owner !== ownerAtMount.current) return <p role="status">Cambiando de cuenta…</p>;

  const notice = error && <ErrorBanner error={error} onRetry={() => {
        if (error.kind === 'generic' && error.retry === 'analysis') void synthesizeAndComplete();
        else if (error.kind === 'generic' && error.retry === 'undo') void undoLastTurn();
        else void fetchNext(null);
      }} />;

  if (currentQuestion && isPortraitQuestion(currentQuestion)) {
    const art = visual?.id === currentQuestion.id ? visual : null;
    return <PortraitFrame index={portraitIndex(currentQuestion)} number={turnNumber} total={maxTurns}
      status={isDemo ? 'Ejemplo local' : 'Entrevista'} selection={art?.count} illustration={art ? art.art : portraitIllustration(revision)}
      info={<WritingSources demo={isDemo} portrait />}
      extra={isDemo ? <span role="status">Preguntas de prueba. Al terminar vas a ver un perfil ficticio.</span>
        : <span>Podés volver a la pregunta anterior antes de terminar.</span>}
      support={<DisclaimerCard compact />}
      onBack={turnNumber > 1 ? undoLastTurn : undefined} busy={thinking}>
      {notice}
      <PortraitCard key={currentQuestion.id} question={currentQuestion} revision={revision}
        onInteract={(count, illustration) => setVisual({ id: currentQuestion.id, count, art: illustration })}
        submitting={thinking} onSubmit={handleAnswer} />
    </PortraitFrame>;
  }

  if (!currentQuestion && error?.kind !== 'crisis') {
    return <PortraitFrame index={-1} total={0} illustration={synthesizing ? 1 : 0}
      label={synthesizing ? 'Tu lectura' : 'Entrevista'} status={isDemo ? 'Ejemplo local' : 'Con cuenta'}
      info={<WritingSources demo={isDemo} portrait />} support={<DisclaimerCard compact />}>
      {notice ?? (synthesizing ? <SynthesisReveal /> : <ThinkingIndicator />)}
    </PortraitFrame>;
  }

  return (
    <WritingRoom art={plates[(turnNumber - 1) % plates.length] ?? 'laguna'} name="Escritura" className="writing-desk">
      <h1 className="sr-only">Un momento para responder</h1>
      <div className="writing-help">
        <DisclaimerCard compact />
        {isDemo && <p role="status" className="pb-2 text-sm leading-relaxed text-text-2">Ejemplo local: preguntas preparadas. Tus respuestas no se envían ni generan un perfil real.</p>}
      </div>

      {notice}

      {error?.kind !== 'crisis' && <div className="grid grid-cols-1 gap-3">
        <div className="flex flex-col gap-1">
          <div className="question-progress" aria-label="Tu recorrido">
            <p className="text-sm text-text-2" aria-live="polite"><ProgressCount value={turnNumber} before="Pregunta " after={isDemo ? ` de ${maxTurns}` : ` · hasta ${maxTurns}`} /></p>
            <div role="progressbar" aria-label="Preguntas completadas" aria-valuenow={Math.max(0, turnNumber - 1)} aria-valuemin={0} aria-valuemax={maxTurns} className="flex gap-1">
              {Array.from({ length: maxTurns }, (_, index) => <span key={index} aria-hidden="true" className={`h-1.5 min-w-0 flex-1 rounded-full ${index < turnNumber - 1 ? 'bg-text-1' : index === turnNumber - 1 ? 'bg-text-3' : 'bg-umbra-shadow'}`} />)}
            </div>
          </div>
          {synthesizing ? (
            <SynthesisReveal />
          ) : !currentQuestion ? (
            error ? null : <ThinkingIndicator />
          ) : (
            <>
              {episode && currentQuestion.id.startsWith('umbra-') && (
                <details key={currentQuestion.id} className="mt-2 text-sm">
                  <summary className="min-h-11 cursor-pointer">Volver a leer la primera situación</summary>
                  <p className="whitespace-pre-line break-words border-l border-current pl-4 leading-relaxed">{episode}</p>
                </details>
              )}
              <QuestionCard
                question={currentQuestion}
                revision={revision}
                onSubmit={handleAnswer}
                submitting={thinking}
              />
              {turnNumber > 1 && (
                <button
                  type="button"
                  onClick={undoLastTurn}
                  disabled={thinking}
                  className="min-h-11 self-start text-sm text-text-2 underline underline-offset-4 hover:text-text-1 disabled:opacity-50"
                  aria-label="Revisar la respuesta anterior"
                >
                  Revisar la respuesta anterior
                </button>
              )}
            </>
          )}
        </div>

        <WritingSources demo={isDemo} />
      </div>}
    </WritingRoom>
  );
}

function ErrorBanner({
  error,
  onRetry,
}: {
  error: FlowError;
  onRetry: () => void;
}) {
  const alert = useRef<HTMLDivElement>(null);
  useEffect(() => {
    alert.current?.scrollIntoView?.({ block:'nearest' });
  }, [error]);
  if (error.kind === 'review_unavailable') {
    return <div role="alert" ref={alert} className="writing-interruption">
      <h3>No pudimos revisar tu respuesta</h3>
      <p>El servicio de revisión falló. Tu respuesta sigue en esta pantalla y el recorrido quedó en pausa. Cuando quieras volver a intentarlo, tocá «Continuar».</p>
      <p><Link href="/cuestionario" target="_blank" rel="noreferrer" className="underline underline-offset-4">Abrir el cuestionario sin IA en otra pestaña</Link></p>
      <p>Si necesitás ayuda ahora, podés consultar «Recursos de apoyo».</p>
    </div>;
  }
  if (error.kind === 'crisis') {
    return (
      <div role="alert" ref={alert} className="writing-interruption">
        <h3>Hagamos una pausa</h3>
        <p className="mt-2 font-body text-sm text-text-2">
          La revisión automática encontró algo que podría necesitar atención y detuvo el recorrido. Puede equivocarse. Si necesitás ayuda, abrí «Recursos de apoyo» o buscá asistencia profesional.
        </p>
        <div className="mt-4">
          <Button variant="secondary" size="sm" onClick={onRetry}>
            Empezar de nuevo
          </Button>
        </div>
      </div>
    );
  }

  const message =
    error.kind === 'generic' && error.message === 'question_changed'
      ? 'Esta pregunta ya cambió. Copiá tu texto si lo necesitás y retomá el recorrido para ver la pregunta vigente.'
      : error.kind === 'generic' && error.message === 'session_closed'
      ? 'Este recorrido ya se cerró. Podés empezar uno nuevo.'
      : error.kind === 'rate_limited'
      ? 'Ya usamos lo del día. Probá mañana para continuar.'
      : error.kind === 'consent'
        ? 'Necesitamos que aceptes los términos antes de empezar.'
        : 'No pudimos completar este paso. Tus respuestas siguen acá. Comprobá la conexión y reintentá.';

  return (
    <Card className="border-accent-rose/30 bg-accent-rose/10">
      <div className="flex items-center justify-between gap-4">
        <p className="font-body text-sm text-accent-rose">{message}</p>
        {error.kind !== 'rate_limited' && error.kind !== 'consent' && (
          <Button variant="secondary" size="sm" onClick={onRetry}>
            Reintentar
          </Button>
        )}
      </div>
    </Card>
  );
}

function SynthesisReveal() {
  return <div role="status" className="paper-wait">
    <AnalysisFilm />
    <h2>Estamos uniendo todo lo que contaste...</h2>
    <p>Cuando termine el análisis, vas a poder elegir si sumás el cuestionario.</p>
  </div>;
}
