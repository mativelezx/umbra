'use client';

import { useId, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { WorkspaceLink as Link } from '@/components/layout/WorkspaceLink';
import { ArrowUpRight, CaretDown, Stack, X } from '@phosphor-icons/react';
import { relatedQuestions } from '@/lib/profile/portrait-links';
import { SourceList } from './SourceList';
import type { PersonalContext, ReflectionReview } from '@/types';
import { ReflectionCard } from './ReflectionCard';
import styles from './Context.module.css';

export function OwnerReflection({ context, inChat = false, onExampleReview }: {
  context: PersonalContext;
  inChat?: boolean;
  onExampleReview?: (value: ReflectionReview) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [refreshing, startTransition] = useTransition();
  const [error, setError] = useState('');
  async function review(next: ReflectionReview) {
    if (saving || refreshing) return;
    if (onExampleReview) return onExampleReview(next);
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
    <ReflectionCard context={context} onReview={review} busy={saving || refreshing} error={error}
      example={Boolean(onExampleReview)} workspace={!inChat} />
    {!inChat && context.interview === 'available' && <div className={styles.continue}>
      <Link className={styles.next} href="/chat" prefetch={false}>Pensarlo en el chat <ArrowUpRight size={17} aria-hidden="true" /></Link>
      {followUps.length > 0 && <>
        <button type="button" className={styles.others} aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
          <Stack size={18} aria-hidden="true" /> Otros temas<span className="sr-only"> de tu entrevista</span>
        </button>
        <dialog ref={dialog} aria-labelledby={title} className={styles.dialog}>
          <header className={styles.bar}>
            <h2 id={title}>Otras preguntas que podés explorar</h2>
            <button type="button" aria-label="Cerrar temas" onClick={() => dialog.current?.close()}><X size={19} /></button>
          </header>
          <p className={styles.hint}>Cada pregunta surge de relacionar dos elecciones con una regla. Abrí un tema para ver las respuestas originales.</p>
          <div className={styles.related}>
            {followUps.map(item => <details key={item.topic} className={styles.detail}>
              <summary>{item.topic}<CaretDown size={16} aria-hidden="true" /></summary>
              <p>{item.question}</p>
              <SourceList sources={context.sources.filter(source => item.sources.includes(source.id))} />
            </details>)}
          </div>
        </dialog>
      </>}
    </div>}
  </>;
}
