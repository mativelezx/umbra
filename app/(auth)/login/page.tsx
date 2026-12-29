'use client';

import { Suspense, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Notice } from '@/components/ui/Notice';
import { t } from '@/lib/i18n/dict';
import { authErrorKey, type AuthFailure } from '@/lib/auth/auth-error-key';
import { BOUNDARY, Room } from '@/components/layout/Room';

// The browser checks the shape only once there is an at sign.
const NAME_OR_EMAIL = '[^@]+|\\s*[^@\\s]+@[^@\\s]+\\s*';

// Reject protocol-relative `//evil.com` and anything that's not a plain
// same-origin path. Middleware only writes safe values here, but the param
// is user-controlled so it still has to be sanitized at the sink. A browser
// drops tabs and line breaks from an address, so `/\t/evil.com` counts too.
function safeRedirectPath(raw: string | null): string {
  if (!raw) return '/dashboard';
  if (!raw.startsWith('/')) return '/dashboard';
  if (raw.startsWith('//') || raw.startsWith('/\\') || /[\t\n\r]/.test(raw)) return '/dashboard';
  return raw;
}

/** A name without an at sign is exchanged on the server, which is the only one
 * that knows the address behind it. */
async function signInWithAlias(name: string, password: string, presentation: boolean): Promise<AuthFailure | null> {
  const res = await fetch('/api/auth/alias', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, password, ...(presentation ? { presentation: true } : {}) }),
  }).catch(() => null);
  if (!res) return { status: 0 };
  if (res.ok) return null;
  const { error } = await res.json().catch(() => ({})) as { error?: string };
  return { code: error, status: res.status };
}

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectedFrom = safeRedirectPath(searchParams.get('redirectedFrom'));

  const presentation = redirectedFrom === '/matiasvelez';
  const [who, setWho] = useState(presentation ? 'matiasvelez' : '');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const alias = !who.includes('@');
    const err = alias
      ? await signInWithAlias(who, password, presentation)
      : (await createClient().auth.signInWithPassword({ email: who.trim(), password })
        .catch((cause: Error) => ({ error: cause }))).error;
    if (err) {
      // A dropped connection is not a wrong password: say which one it was.
      setError(t(authErrorKey(err, 'auth.login_failed')));
      setLoading(false);
      return;
    }
    // The session was opened on the server: a full load lets the app read it.
    if (alias) { window.location.assign(redirectedFrom); return; }
    router.push(redirectedFrom);
    router.refresh();
  }

  return <>
    {presentation ? <>
      <h1>Demostración de <b>Umbra</b></h1>
      <p>El caso de Mati trae respuestas de ejemplo que podés editar. El análisis se ejecuta cuando terminás la entrevista.</p>
    </> : <h1>Entrar a <b>tu cuenta</b></h1>}
    <form onSubmit={onSubmit}>
      <Input type="text" inputMode="email" label={t('auth.field_login')} value={who} onChange={e => setWho(e.target.value)} required
        pattern={NAME_OR_EMAIL} title={t('auth.email_invalid')} autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} />
      <Input type="password" label={t('auth.field_password')} value={password} onChange={e => setPassword(e.target.value)} required autoComplete="current-password" />
      {error && <Notice error>{error}</Notice>}
      <Button type="submit" loading={loading}>{t('auth.login_cta')}</Button>
    </form>
    <div className="crossroads">
      <Link href="/forgot-password" className="text-act">Olvidé mi contraseña</Link>
      <p>{t('auth.switch_to_register')} <Link href="/register" prefetch={false} className="text-act">{t('auth.sign_up')}</Link></p>
    </div>
  </>;
}

export default function LoginPage() {
  return <Room figure="entering" title={<>Lo que contaste <b>sigue acá.</b></>} text="Tu lectura, tus actividades y tus conversaciones, como las dejaste." note={BOUNDARY}>
    <Suspense fallback={<p role="status">Cargando…</p>}><LoginContent /></Suspense>
  </Room>;
}
