'use client';

import { useId, useRef, useState } from 'react';
import { ArrowRight, PencilSimple, X } from '@phosphor-icons/react';
import { Button } from '@/components/ui/Button';
import { Tick } from '@/components/ui/Tick';
import { CHOICE_CONTEXT_MAX } from '@/lib/onboarding/answer';
import { wordCount } from '@/lib/utils';
import type { OpenTextAnswer } from '@/types';
import styles from '@/components/portrait/Portrait.module.css';
import { useRevision } from '../RevisionContext';

/** Optional nuance is distinct from a free response. Removing the note
 * excludes it from the request. The person can reopen it before moving on. */
export function ChoiceActions({ questionId, ready, submitting, onChoice, onWrite }: {
  questionId: string;
  ready: boolean;
  submitting: boolean;
  onChoice: (context?: string) => void;
  onWrite: (answer: OpenTextAnswer) => void;
}) {
  const id = useId();
  const field = useRef<HTMLTextAreaElement>(null);
  const revision = useRevision(questionId);
  const initialText = revision?.type === 'open_text' ? revision.text : revision?.context;
  const [open, setOpen] = useState(Boolean(initialText));
  const [onlyText, setOnlyText] = useState(revision?.type === 'open_text');
  const [draft, setDraft] = useState(initialText ?? '');
  const text = draft.trim();
  const replacing = open && (onlyText || !ready);
  const canSend = replacing ? wordCount(text) >= 6 : ready;

  function continueWithAnswer() {
    if (!canSend || submitting) return;
    if (replacing) onWrite({ type: 'open_text', questionId, answeredAt: new Date().toISOString(), text });
    else onChoice(open && text ? text : undefined);
  }

  return <>
    <div className={styles.notes}>
      <button type="button" className="text-act" aria-expanded={open} aria-controls={id} disabled={submitting} onClick={() => {
        if (!open) {
          setOnlyText(!ready);
          requestAnimationFrame(() => field.current?.focus());
        }
        setOpen(!open);
      }}>
        {open ? <><X size={18} aria-hidden="true" />Quitar el texto</> : <><PencilSimple size={19} aria-hidden="true" />
          {text ? 'Recuperar mi texto' : ready ? 'Agregar contexto' : 'Responder con mis palabras'}</>}
      </button>
      <div className="field" id={id} hidden={!open}>
        {open && <>
          <label htmlFor={id + '-field'}>{replacing ? '¿Cómo lo dirías vos?' : '¿Qué cambia según la situación?'}</label>
          <textarea id={id + '-field'} ref={field} value={draft} readOnly={submitting} rows={3}
            aria-describedby={id + '-hint'} maxLength={CHOICE_CONTEXT_MAX} placeholder="Podés contar qué pasó o cuándo actuarías distinto…"
            onChange={event => setDraft(event.target.value)} />
          <p id={id + '-hint'}>{replacing
            ? 'Escribí al menos 6 palabras. La IA y el modelo experimental lo leen como texto libre.'
            : 'La IA recibe tu elección y la aclaración. Ninguna cambia los promedios ni entra en el modelo experimental.'} {draft.length} de {CHOICE_CONTEXT_MAX} caracteres.</p>
          {ready && <Tick checked={onlyText} disabled={submitting} onChange={event => setOnlyText(event.target.checked)}>Usar solo mi texto, sin mi selección</Tick>}
        </>}
      </div>
    </div>
    <div className={styles.actions}>
      <Button type="button" onClick={continueWithAnswer} disabled={!canSend} loading={submitting}>Continuar <ArrowRight size={20} aria-hidden="true" /></Button>
    </div>
  </>;
}
