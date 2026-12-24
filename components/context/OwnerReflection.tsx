'use client';

import { useId, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { WorkspaceLink as Link } from '@/components/layout/WorkspaceLink';
import { ArrowRight, Stack, X } from '@phosphor-icons/react';
import { relatedQuestions } from '@/lib/profile/portrait-links';
import { SourceList } from './SourceList';
import type { PersonalContext, ReflectionReview } from '@/types';
import { Idea, IdeaOutside, ideaOrigin } from './Idea';
import { IdeaSpread } from './IdeaSpread';
import styles from './Idea.module.css';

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
  if (inChat) {
    const state = { onReview: review, busy: saving || refreshing, error };
    return context.reflection.review === 'dismissed' ? <IdeaOutside {...state} /> : <Idea context={context} {...state}>
      <SourceList sources={ideaOrigin(context).sources} />
    </Idea>;
  }
  const followUps = relatedQuestions(context);
  return <IdeaSpread context={context} onReview={review} busy={saving || refreshing} error={error}>
    <div className={styles.go}>
      <Link className="act" href="/chat" prefetch={false}>Pensarlo en el chat <ArrowRight size={19} aria-hidden="true" /></Link>
      {followUps.length > 0 && <button type="button" className={styles.others} aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
        <Stack size={19} aria-hidden="true" /> Otros temas<span className="sr-only"> de tu entrevista</span>
      </button>}
    </div>
    {followUps.length > 0 && <dialog ref={dialog} aria-labelledby={title} className={`window ${styles.related}`}>
      <header>
        <h2 id={title}>Otras preguntas que podés explorar</h2>
        <button type="button" aria-label="Cerrar temas" onClick={() => dialog.current?.close()}><X size={20} /></button>
      </header>
      <p>Cada una sale de cruzar dos respuestas con una regla. Abrí un tema para verlas.</p>
      {followUps.map(item => <details key={item.topic}>
        <summary>{item.topic}</summary>
        <p>{item.question}</p>
        <SourceList sources={context.sources.filter(source => item.sources.includes(source.id))} />
      </details>)}
    </dialog>}
  </IdeaSpread>;
}
