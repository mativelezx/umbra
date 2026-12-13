'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowUpRight, CaretDown } from '@phosphor-icons/react';
import { relatedQuestions } from '@/lib/profile/portrait-links';
import { SourceList } from './SourceList';
import type { PersonalContext, ReflectionReview } from '@/types';
import { ReflectionCard } from './ReflectionCard';
import styles from './Context.module.css';

export function OwnerReflection({ context, inChat = false }: { context: PersonalContext; inChat?: boolean }) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [refreshing, startTransition] = useTransition();
  const [error, setError] = useState('');
  async function review(next: ReflectionReview) {
    if (saving || refreshing) return;
    setSaving(true);
    setError('');
    try {
      const res = await fetch('/api/reflection', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ profileId: context.profileId, updatedAt: context.updatedAt, review: next }),
      });
      if (res.status === 409) {
        setError('Tu perfil cambió en otro lugar. Revisá la versión actual antes de elegir.');
      } else if (!res.ok || !(await res.json()).ok) {
        throw new Error('save_failed');
      }
      // Always reload the server projection. A client cannot restore
      // withdrawn sources or reuse an out-of-date generation locally.
      startTransition(() => router.refresh());
    } catch {
      setError('No se pudo guardar tu elección. La anterior sigue vigente. Volvé a intentarlo.');
    } finally { setSaving(false); }
  }
  if (!context.reflection) return null;
  const followUps = inChat ? [] : relatedQuestions(context);
  return <>
    <ReflectionCard context={context} onReview={review} busy={saving || refreshing} error={error} />
    {followUps.length > 0 && <section className={styles.related} aria-label="Otros temas de tu entrevista">
      <h3>Otras preguntas que podés explorar</h3>
      {followUps.map(item => <details key={item.topic} className={styles.detail}>
        <summary>{item.topic}<CaretDown size={16} aria-hidden="true" /></summary>
        <p>{item.question}</p>
        <p className={styles.hint}>Una regla propone esta pregunta a partir de dos elecciones tuyas.</p>
        <SourceList sources={context.sources.filter(source => item.sources.includes(source.id))} />
      </details>)}
    </section>}
    {!inChat && context.reflection.review !== 'dismissed' &&
      <Link className={styles.next} href="/chat" prefetch={false}>Pensarlo en el chat <ArrowUpRight size={17} aria-hidden="true" /></Link>}
  </>;
}
