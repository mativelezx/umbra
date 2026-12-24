'use client';

import { useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { LonePage } from '@/components/layout/LonePage';
import { Button } from '@/components/ui/Button';
import { buttonClass } from '@/components/ui/button-class';
import { Notice } from '@/components/ui/Notice';
import { Tick } from '@/components/ui/Tick';
import { createClient } from '@/lib/supabase/client';
import { useOnboardingStore } from '@/lib/store/onboarding-store';

/** What each answer of the server means for the person. An unknown code never
 * reaches the screen. */
const PROBLEMS: Record<string, string> = {
  token_expired: 'Este enlace ya venció. Pedí uno nuevo.',
  token_already_used: 'Este enlace ya se usó.',
  not_found: 'No reconocemos este enlace. Pedí uno nuevo.',
  validation: 'El enlace está incompleto. Abrilo de nuevo desde el email o pedí otro.',
  token_mismatch: 'Este enlace es de otra cuenta. Entrá con la que querés eliminar.',
  session_expired: 'Tu sesión terminó. Entrá de nuevo y volvé a abrir el enlace.',
  cascade_failed: 'La eliminación no llegó a completarse. Probá de nuevo antes de que venza el enlace.',
};

function ConfirmContent() {
  const router = useRouter();
  const token = useSearchParams().get('token') ?? '';
  const [loading, setLoading] = useState(false);
  const [purgeResearch, setPurgeResearch] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function handleConfirm() {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/account/delete/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, purgeResearch }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(PROBLEMS[data.error] ?? 'No pudimos eliminar la cuenta. Sigue activa. Probá de nuevo.');
        return;
      }
      useOnboardingStore.getState().bindUser(null);
      useOnboardingStore.persist.clearStorage();
      setDone(true);
      // Sign out and redirect
      const supabase = createClient();
      await supabase.auth.signOut();
      setTimeout(() => router.push('/'), 2000);
    } catch {
      setError('No pudimos conectarnos. Revisá tu conexión y probá de nuevo.');
    } finally {
      setLoading(false);
    }
  }

  if (done) return <LonePage figure="entering" history={false}><div role="status">
    <h1>Tu cuenta <b>ya no está.</b></h1>
    <p>Se eliminó de Umbra. Volvemos al inicio.</p>
  </div></LonePage>;

  return <LonePage figure="deciding">
    <h1>¿Eliminar <b>tu cuenta?</b></h1>
    <p>Se van tus respuestas, tu lectura, tus conversaciones y tus actividades. No se puede deshacer. Si querés guardarlas, <Link href="/settings/export">descargá tus datos antes</Link>.</p>
    <div className="acts">
      <Tick checked={purgeResearch} onChange={e => setPurgeResearch(e.target.checked)}>Retirar también mi aporte a la investigación
        <small>Si participaste y no marcás esto, se conserva la copia que no lleva tu nombre.</small></Tick>
      {(error || !token) && <Notice error>{error ?? PROBLEMS.validation} <Link href="/settings/delete">Pedir otro enlace</Link></Notice>}
      <Button onClick={handleConfirm} loading={loading} disabled={!token}>Eliminar ahora</Button>
      <Link href="/settings" className={buttonClass({ variant: 'secondary' })}>Conservar mi cuenta</Link>
    </div>
    <p>El enlace sirve una sola vez y vence cinco minutos después de pedirlo.</p>
  </LonePage>;
}

export default function DeleteConfirmPage() {
  return <Suspense fallback={<p role="status">Cargando…</p>}><ConfirmContent /></Suspense>;
}
