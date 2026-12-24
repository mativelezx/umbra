'use client';

import { GenerationNotice } from '@/components/ui/GenerationNotice';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Notice } from '@/components/ui/Notice';
import { t } from '@/lib/i18n/dict';
import { authErrorKey } from '@/lib/auth/auth-error-key';
import { BOUNDARY, Room } from '@/components/layout/Room';

export default function RegisterPage() {
  const router = useRouter();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmSent, setConfirmSent] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError(t('auth.weak_password'));
      return;
    }

    setLoading(true);
    const { data, error: err } = await createClient().auth.signUp({
      email,
      password,
      options: {
        data: { full_name: name.trim() || null },
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/consent`,
      },
    }).catch((cause: Error) => ({ data: { session: null }, error: cause }));

    if (err) {
      setError(t(authErrorKey(err, 'auth.register_failed')));
      setLoading(false);
      return;
    }

    // When Supabase has email confirmation enabled, signUp returns a user
    // but no session. The user must click the link in their email, which
    // hits /auth/callback and exchanges the PKCE code for a real session.
    // Redirecting to /consent now would leave them unauthenticated there.
    if (!data.session) {
      setConfirmSent(true);
      setLoading(false);
      return;
    }

    // Registration must not depend on an optional welcome email. The server
    // authenticates the account and deduplicates retries at the mail provider.
    void fetch('/api/account/welcome', {method:'POST'}).catch(() => undefined);
    router.push('/consent');
    router.refresh();
  }

  if (confirmSent) return <Room figure="sending" title={<>Falta <b>un paso.</b></>} text="La cuenta se activa cuando abrís el enlace." note={BOUNDARY}>
    <h1>Revisá <b>tu email</b></h1>
    <p>Lo mandamos a <b>{email}</b>.</p>
    <div className="crossroads"><Notice>{t('auth.check_email')}</Notice>
      <p>¿Ya lo abriste? <Link href="/login" prefetch={false} className="text-act">{t('auth.sign_in')}</Link></p></div>
  </Room>;

  return <Room figure="entering" history={false} title={<>Empezás <b>en blanco.</b></>} text="Umbra sabe de vos solo lo que le cuentes. Y en el chat elegís si lo usa." note={BOUNDARY}>
    <h1>Crear <b>tu cuenta</b></h1>
    <GenerationNotice offerQuestionnaire>El servicio de IA está en pausa. Crear una cuenta no habilita por ahora las preguntas guiadas ni una lectura nueva.</GenerationNotice>
    <form onSubmit={onSubmit}>
      <Input type="text" label={t('auth.field_name')} hint={t('auth.field_name_hint')} value={name} onChange={e => setName(e.target.value)} autoComplete="name" />
      <Input type="email" label={t('auth.field_email')} hint={t('auth.field_email_hint')} value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email" />
      <Input type="password" label={t('auth.field_password')} hint={t('auth.field_password_hint')} value={password} onChange={e => setPassword(e.target.value)} required autoComplete="new-password" />
      {error && <Notice error>{error}</Notice>}
      <Button type="submit" loading={loading}>{t('auth.register_cta')}</Button>
    </form>
    <div className="crossroads"><p>{t('auth.switch_to_login')} <Link href="/login" prefetch={false} className="text-act">{t('auth.sign_in')}</Link></p></div>
  </Room>;
}
