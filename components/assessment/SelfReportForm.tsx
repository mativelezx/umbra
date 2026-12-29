'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check } from '@phosphor-icons/react';
import { Brand } from '@/components/layout/Brand';
import { useAuth } from '@/lib/providers/auth-context';
import { BFI2S_VERSION, createSelfReport, extractSelfReport } from '@/lib/assessment/bfi2s';
import type { BigFiveSelfReport } from '@/types';
import { QuestionnaireIntro } from './QuestionnaireIntro';
import { QuestionnaireItems } from './QuestionnaireItems';
import { QuestionnaireReview } from './QuestionnaireReview';
import { SelfReportSummary } from './SelfReportSummary';
import styles from './SelfReport.module.css';

const messages: Record<string, string> = {
  session_expired: 'Tu sesión venció. Volvé a entrar antes de guardar.',
  profile_changed: 'Tu perfil cambió mientras guardabas. Revisá tu cuenta y reintentá.',
};

type Props = { onContinue: () => void; initialAnswers?: readonly number[] } & (
  | { localOnly: true; profileId?: never; existing?: never }
  | { localOnly?: false; profileId: string; existing?: boolean }
);

function bfiDraftKey(profileId?: string) {
  return profileId ? `umbra-bfi-draft-${profileId}` : null;
}

function loadBfiDraft(profileId?: string): { page: number; answers: (number | null)[]; accepted: boolean } | null {
  const key = bfiDraftKey(profileId);
  if (!key || typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { page?: number; answers?: (number | null)[]; accepted?: boolean };
    if (!Array.isArray(parsed.answers) || parsed.answers.length !== 30) return null;
    return {
      page: typeof parsed.page === 'number' && parsed.page >= -1 && parsed.page <= 5 ? parsed.page : -1,
      answers: parsed.answers,
      accepted: Boolean(parsed.accepted),
    };
  } catch {
    return null;
  }
}

/** The published instrument, on a screen of its own: what happens with the
 * answers, five blocks of six phrases, a last look and the result. */
export function SelfReportForm({ profileId, onContinue, existing = false, localOnly = false, initialAnswers }: Props) {
  const { user } = useAuth();
  const owner = useRef(user?.id);
  const active = useRef(true);
  const abort = useRef<AbortController | null>(null);
  const demo = process.env.NEXT_PUBLIC_DEMO_MODE === 'true';
  // -1 is the introduction, 0 to 4 are the blocks and 5 is the review.
  const [page, setPage] = useState(-1);
  const [answers, setAnswers] = useState<(number | null)[]>(() => Array(30).fill(null));
  const [accepted, setAccepted] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<BigFiveSelfReport | null>(null);

  // Restore saved questionnaire draft after mount to avoid SSR hydration mismatches.
  useEffect(() => {
    const saved = !localOnly && !demo ? loadBfiDraft(profileId) : null;
    if (saved) {
      setPage(saved.page);
      setAnswers(saved.answers);
      setAccepted(saved.accepted);
    }
    setHydrated(true);
  }, [localOnly, demo, profileId]);

  useEffect(() => {
    const key = !localOnly && !demo ? bfiDraftKey(profileId) : null;
    if (!hydrated || !key || typeof window === 'undefined') return;
    try {
      if (result) {
        window.sessionStorage.removeItem(key);
      } else if (page >= 0 || accepted || answers.some(value => value !== null)) {
        window.sessionStorage.setItem(key, JSON.stringify({ page, answers, accepted }));
      }
    } catch {
      // Ignore storage failures.
    }
  }, [hydrated, localOnly, demo, profileId, page, answers, accepted, result]);
  const heading = useRef<HTMLHeadingElement>(null);
  const outcome = useRef<HTMLElement>(null);
  const step = result ? 6 : page;
  const shown = useRef(step);
  useEffect(() => { active.current = true; return () => { active.current = false; abort.current?.abort(); }; }, []);
  useEffect(() => {
    if (shown.current === step) return;
    shown.current = step;
    (step === 6 ? outcome.current : heading.current)?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [step]);
  const currentOwner = localOnly || demo || owner.current === user?.id;
  if (!currentOwner) return <main><p role="status">La sesión cambió. Volvé a abrir el cuestionario desde tu cuenta.</p></main>;

  function answer(position: number, value: number) {
    setAnswers(previous => previous.map((current, i) => i === position ? value : current));
  }
  function turn(next: number) {
    setError(null);
    setPage(next);
  }
  async function save() {
    if (saving || !accepted || answers.some(value => value === null)) return;
    setSaving(true); setError(null);
    try {
      if (localOnly || demo) { setResult(createSelfReport(answers, new Date().toISOString())); return; }
      abort.current = new AbortController();
      const response = await fetch('/api/self-report', { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: abort.current.signal, body: JSON.stringify({ profileId, instrument: BFI2S_VERSION, answers, accepted: true }) });
      const body = await response.json();
      if (!active.current) return;
      const report = extractSelfReport({ selfReport: body.data?.selfReport });
      if (!response.ok || !body.ok || !report) {
        setError(messages[body.error] ?? 'No pudimos guardar. Tus respuestas siguen en esta pantalla; podés reintentar.');
        return;
      }
      setResult(report);
    } catch { if (active.current) setError('No pudimos conectar. Tus respuestas siguen acá; probá guardar otra vez.'); }
    finally { if (active.current) setSaving(false); }
  }

  if (result) return <main ref={outcome} tabIndex={-1} className={styles.outcome} data-assessment="result">
    <header><Brand />
      <p role="status"><Check size={17} weight="bold" aria-hidden="true" />{localOnly ? 'Solo en esta pestaña. Tus respuestas no se enviaron a una cuenta ni a la IA.' : demo ? 'Resultado de esta prueba local. No se guardó en una cuenta.' : 'Tus respuestas quedaron guardadas.'}</p>
    </header>
    <h1 className="sr-only">Tu cuestionario</h1>
    <SelfReportSummary report={result} showRetake={false} localOnly={localOnly} />
    <div className="acts">{localOnly ? <>
      <button type="button" className="act" onClick={() => { setResult(null); turn(5); }}>Revisar y cambiar respuestas</button>
      <button type="button" className="quiet-act" onClick={onContinue}>Borrar y salir</button>
    </> : <button type="button" className="act" onClick={onContinue}>Continuar <ArrowRight size={20} aria-hidden="true" /></button>}</div>
  </main>;
  if (page === 5) return <QuestionnaireReview heading={heading} answers={answers} localOnly={localOnly} demo={demo} existing={existing}
    saving={saving} error={error} onAnswer={answer} onBack={() => turn(4)} onSave={() => void save()} onLeave={onContinue} />;
  if (page >= 0) return <QuestionnaireItems heading={heading} page={page} answers={answers} localOnly={localOnly}
    onAnswer={answer} onPage={turn} onLeave={onContinue} />;
  return <QuestionnaireIntro heading={heading} localOnly={localOnly} demo={demo} existing={existing} started={answers.some(value => value !== null)}
    prefilled={!!initialAnswers} accepted={accepted} onAccept={setAccepted} onStart={() => {
      if (initialAnswers && !localOnly && !existing && !demo) {
        setAnswers(previous => previous.map((value, index) => value ?? initialAnswers[index] ?? null));
      }
      turn(0);
    }} onLeave={onContinue} />;
}
