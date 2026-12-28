'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Copy } from '@phosphor-icons/react';
import { SupportLines } from '@/components/chat/SupportLines';
import { Room } from '@/components/layout/Room';
import { Notice } from '@/components/ui/Notice';
import { StepDetails } from '@/components/ui/StepDetails';
import { Textarea } from '@/components/ui/Textarea';
import { quotaResetPhrase } from '@/lib/chat/quota';
import { CHATGPT_SEED_PROMPT } from '@/lib/prompts/chatgpt-seed-prompt';
import { SupportHelp } from './SupportHelp';
import styles from './Onboarding.module.css';

type Step = 'copy' | 'paste' | 'seeding';

type SeedError =
  | { kind: 'rate_limited' }
  | { kind: 'crisis' }
  | { kind: 'review_unavailable' }
  | { kind: 'consent' }
  | { kind: 'expired' }
  | { kind: 'generic'; message: string };

interface SeedFromChatgptFlowProps {
  onSeeded: (sessionId: string) => void;
  onBack: () => void;
}

const MIN_PASTE_LENGTH = 300;
const MAX_PASTE_LENGTH = 14000;
const SEED_DRAFT_KEY = 'umbra-seed-draft-v1';

export function SeedFromChatgptFlow({
  onSeeded,
  onBack,
}: SeedFromChatgptFlowProps) {
  const [step, setStep] = useState<Step>('copy');
  const [copied, setCopied] = useState(false);
  const [pasted, setPasted] = useState('');
  const [hydrated, setHydrated] = useState(false);
  const [error, setError] = useState<SeedError | null>(null);

  // Restore saved paste draft after mount to keep SSR and client hydration identical.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const saved = JSON.parse(window.sessionStorage.getItem(SEED_DRAFT_KEY) ?? 'null') as { step?: Step; pasted?: string } | null;
      if (saved?.pasted && typeof saved.pasted === 'string') {
        setPasted(saved.pasted);
        if (saved.step === 'paste') setStep('paste');
      }
    } catch {
      // Ignore malformed storage values.
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated || typeof window === 'undefined' || step === 'seeding') return;
    try {
      if (pasted) {
        window.sessionStorage.setItem(SEED_DRAFT_KEY, JSON.stringify({ step, pasted }));
      } else {
        window.sessionStorage.removeItem(SEED_DRAFT_KEY);
      }
    } catch {
      // Ignore storage failures.
    }
  }, [hydrated, step, pasted]);

  const field = useRef<HTMLTextAreaElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const shown = useRef(step);

  const demo = process.env.NEXT_PUBLIC_DEMO_MODE === 'true';
  const length = pasted.trim().length;
  const hint = pasted.length >= MAX_PASTE_LENGTH ? `Llegaste a ${MAX_PASTE_LENGTH.toLocaleString('es-AR')} caracteres. Si el texto seguía, el resto quedó afuera.`
    : length < MIN_PASTE_LENGTH ? `Mínimo ${MIN_PASTE_LENGTH} caracteres · ${length}` : `${length.toLocaleString('es-AR')} caracteres`;

  useEffect(() => {
    if (shown.current === step) return;
    shown.current = step;
    page.current?.querySelector('h1')?.focus({ preventScroll: true });
    if (window.scrollY) window.scrollTo({ top: 0, behavior: 'instant' });
  }, [step]);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(CHATGPT_SEED_PROMPT);
      setCopied(true);
    } catch {
      // The browser refused: leave the text selected, ready to copy by hand.
      field.current?.select();
    }
  }

  async function handleSeed() {
    setError(null);
    if (demo) {
      try { window.sessionStorage.removeItem(SEED_DRAFT_KEY); } catch { /* ignore */ }
      onSeeded('demo-session');
      return;
    }
    setStep('seeding');

    try {
      const res = await fetch('/api/onboarding/seed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rawText: pasted.trim() }),
      });

      const data = await res.json();

      if (!res.ok || !data.ok) {
        const code = data.error ?? 'generic';
        if (code === 'rate_limited') setError({ kind: 'rate_limited' });
        else if (code === 'crisis') setError({ kind: data.severity === 'classifier_error' ? 'review_unavailable' : 'crisis' });
        else if (code === 'consent_required') setError({ kind: 'consent' });
        else if (code === 'session_expired') setError({ kind: 'expired' });
        else setError({ kind: 'generic', message: code });
        setStep('paste');
        return;
      }

      try { window.sessionStorage.removeItem(SEED_DRAFT_KEY); } catch { /* ignore */ }
      onSeeded(data.data.sessionId);
    } catch (e) {
      setError({
        kind: 'generic',
        message: e instanceof Error ? e.message : 'network',
      });
      setStep('paste');
    }
  }

  // Blank all the way: another assistant wrote this. It turns into the person's
  // own history with the three questions that follow.
  return <Room figure="reading" history={false} title={<>Lo escribe otra IA. <b>Lo corregís vos.</b></>} bar={<>
    <button type="button" aria-label="Volver" disabled={step === 'seeding'} onClick={step === 'copy' ? onBack : () => setStep('copy')}><ArrowLeft size={20} aria-hidden="true" /></button>
    <p aria-live="polite"><span className="sr-only">Paso </span><b>{step === 'copy' ? 1 : 2}</b> de 2</p>
  </>} foot={<>
    <span>{demo ? 'Ejemplo local: tu texto no se envía ni se analiza.' : 'La IA puede equivocarse. No es terapia ni diagnóstico.'}</span>
    <SupportHelp />
    <StepDetails step="imported" />
  </>}>
    <div ref={page} key={step}>
      {step === 'copy' && <>
        <h1 tabIndex={-1}>Copiá <b>esta consigna</b></h1>
        <p>Pegala en una conversación nueva de ChatGPT y sumá una situación que quieras compartir, sin nombres. No hace falta activar la memoria.</p>
        <div className={`field ${styles.message}`}>
          <textarea ref={field} aria-label="Consigna para copiar en ChatGPT" readOnly value={CHATGPT_SEED_PROMPT} />
        </div>
        <div className="acts">
          <button type="button" className={copied ? 'quiet-act' : 'act'} onClick={handleCopy}>
            {copied ? <><Check size={19} weight="bold" aria-hidden="true" /> Copiada</> : <><Copy size={19} aria-hidden="true" /> Copiar consigna</>}
          </button>
          <button type="button" className={copied ? 'act' : 'quiet-act'} onClick={() => setStep('paste')}>Ya lo pegué, continuar <ArrowRight size={19} aria-hidden="true" /></button>
          <span role="status" className="sr-only">{copied && 'Consigna copiada'}</span>
        </div>
      </>}

      {step === 'paste' && <>
        <h1 tabIndex={-1}>Pegá <b>la respuesta acá</b></h1>
        <p>Quitá los datos privados y lo que no te represente. Después respondés hasta tres preguntas con tu propia experiencia.</p>
        <form onSubmit={event => { event.preventDefault(); if (length >= MIN_PASTE_LENGTH) void handleSeed(); }}>
          {error && <Notice error>{trouble(error)}</Notice>}
          {error?.kind === 'crisis' && <SupportLines />}
          <Textarea label="Respuesta de ChatGPT" value={pasted} onChange={event => setPasted(event.target.value)} rows={11}
            placeholder="Pegá acá la parte que quieras compartir…" maxLength={MAX_PASTE_LENGTH} hint={hint} autoComplete="off" />
          <button type="submit" className="act" disabled={length < MIN_PASTE_LENGTH}>{demo ? 'Continuar con el ejemplo' : 'Continuar con verificación'} <ArrowRight size={20} aria-hidden="true" /></button>
        </form>
      </>}

      {step === 'seeding' && <div role="status" className={styles.wait}>
        <span className="spinner" aria-hidden="true" />
        <h1 tabIndex={-1}>Preparando <b>tus preguntas…</b></h1>
        <p>Estamos revisando el texto que trajiste.</p>
      </div>}
    </div>
  </Room>;
}

function trouble(error: SeedError) {
  switch (error.kind) {
    case 'rate_limited': return `Llegaste al límite de uso de hoy. Se renueva ${quotaResetPhrase()}.`;
    case 'review_unavailable': return 'El servicio no pudo revisar el texto y la importación quedó en pausa. Tu borrador sigue acá para volver a intentarlo.';
    case 'crisis': return 'La revisión automática detuvo la importación. Puede equivocarse. Si necesitás ayuda, llamá a uno de estos servicios.';
    case 'consent': return 'Necesitamos que aceptes los términos antes de empezar.';
    case 'expired': return 'Tu sesión venció. Copiá tu texto y volvé a entrar para seguir.';
    default: return 'No se pudo importar el texto. Revisá tu conexión y volvé a intentarlo.';
  }
}
