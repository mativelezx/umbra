'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Room } from '@/components/layout/Room';
import { Button } from '@/components/ui/Button';
import { Notice } from '@/components/ui/Notice';
import { Textarea } from '@/components/ui/Textarea';
import { useOnboardingStore } from '@/lib/store/onboarding-store';
import { wordCount } from '@/lib/utils';

const minWords = 20;
const halfYear = 180 * 24 * 60 * 60 * 1000;

function cartaDraftKey(profileId: string) {
  return `umbra-carta-draft-${profileId}`;
}

/** A blank sheet until there is a letter on it. */
export function CartaForm({ profileId, initialContent }: { profileId: string; initialContent?: string }) {
  const router = useRouter();
  const [content, setContent] = useState(initialContent ?? '');
  const [hydrated, setHydrated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const demo = process.env.NEXT_PUBLIC_DEMO_MODE === 'true';
  const words = wordCount(content);
  const written = words >= minWords;
  const unlockDate = new Date(Date.now() + halfYear).toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const saved = window.sessionStorage.getItem(cartaDraftKey(profileId));
      if (saved) setContent(saved);
    } catch {
      // Ignore storage failures.
    }
    setHydrated(true);
  }, [profileId]);

  useEffect(() => {
    if (!hydrated || typeof window === 'undefined') return;
    try {
      if (content) {
        window.sessionStorage.setItem(cartaDraftKey(profileId), content);
      } else {
        window.sessionStorage.removeItem(cartaDraftKey(profileId));
      }
    } catch {
      // Ignore storage failures.
    }
  }, [hydrated, profileId, content]);

  function clearDraft() {
    try { window.sessionStorage.removeItem(cartaDraftKey(profileId)); } catch { /* ignore */ }
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!written || loading) return;
    setLoading(true);
    setError(null);
    if (demo) {
      clearDraft();
      useOnboardingStore.getState().reset();
      setTimeout(() => router.push('/dashboard'), 300);
      return;
    }
    try {
      const res = await fetch('/api/carta', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profileId, content }),
      });
      if (!res.ok) {
        setError('No pudimos guardar tu carta. Probá de nuevo.');
        setLoading(false);
        return;
      }
      clearDraft();
      useOnboardingStore.getState().reset();
      router.push('/dashboard');
    } catch {
      setError('No pudimos conectar. Tu texto sigue acá; intentá guardarlo otra vez.');
      setLoading(false);
    }
  }

  return <Room wide figure="sending" history={written} title={written ? <>Esta carta <b>es tuya.</b></> : <>Una carta para <b>más adelante.</b></>}
    text={`Se abre el ${unlockDate}.`} note={demo && 'Ejemplo local: esta carta no se guarda. Al continuar vas al resultado ficticio.'}>
    <h1>Escribile a <b>tu vos de 6 meses</b></h1>
    <p>{initialContent && <b>Carta de ejemplo editable. </b>}¿Qué querés que recuerde? Es opcional: también podés ir directo al resultado.</p>
    <form onSubmit={save}>
      <Textarea label="Tu carta para dentro de seis meses" value={content} onChange={event => setContent(event.target.value)} rows={9} maxLength={1500}
        placeholder="Cuando leas esto…" hint={written ? `${words} palabras` : `Mínimo ${minWords} palabras · ${words}`} />
      {error && <Notice error>{error}</Notice>}
      <div className="acts" style={{ marginTop: 0, justifyContent: 'space-between' }}>
        <button type="button" className="text-act" onClick={() => { clearDraft(); useOnboardingStore.getState().reset(); router.push('/dashboard'); }}>Saltear</button>
        <Button type="submit" disabled={!written} loading={loading}>{demo ? 'Continuar al ejemplo' : 'Guardar mi carta'}</Button>
      </div>
    </form>
  </Room>;
}
