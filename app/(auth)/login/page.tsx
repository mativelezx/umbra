'use client';

import { Suspense, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Notice } from '@/components/ui/Notice';
import { t } from '@/lib/i18n/dict';
import { authErrorKey } from '@/lib/auth/auth-error-key';
import { BOUNDARY, Room } from '@/components/layout/Room';

// Reject protocol-relative `//evil.com` and anything that's not a plain
// same-origin path. Middleware only writes safe values here, but the param
// is user-controlled so it still has to be sanitized at the sink.
function safeRedirectPath(raw: string | null): string {
  if (!raw) return '/dashboard';
  if (!raw.startsWith('/')) return '/dashboard';
  if (raw.startsWith('//') || raw.startsWith('/\\')) return '/dashboard';
  return raw;
}

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectedFrom = safeRedirectPath(searchParams.get('redirectedFrom'));

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { error: err } = await createClient().auth.signInWithPassword({ email, password })
      .catch((cause: Error) => ({ error: cause }));
    if (err) {
      // A dropped connection is not a wrong password: say which one it was.
      setError(t(authErrorKey(err, 'auth.login_failed')));
      setLoading(false);
      return;
    }
    router.push(redirectedFrom);
    router.refresh();
  }

  return <>
    <h1>Entrar a <b>tu cuenta</b></h1>
    <form onSubmit={onSubmit}>
      <Input type="email" label={t('auth.field_email')} value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email" />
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
