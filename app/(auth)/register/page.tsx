'use client';

import { GenerationNotice } from '@/components/ui/GenerationNotice';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Notice } from '@/components/ui/Notice';
import { t } from '@/lib/i18n/dict';
import { authErrorKey } from '@/lib/auth/auth-error-key';
import { BOUNDARY, Room } from '@/components/layout/Room';

export default function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError(t('auth.weak_password'));
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim() || undefined, email: email.trim(), password }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        setError(t(authErrorKey({ code: body.error, status: res.status }, 'auth.register_failed')));
        setLoading(false);
        return;
      }
      // The session was opened on the server: a full load lets middleware & client read the cookies cleanly.
      window.location.assign('/consent');
    } catch {
      setError(t(authErrorKey({ status: 0 }, 'auth.register_failed')));
      setLoading(false);
    }
  }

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
