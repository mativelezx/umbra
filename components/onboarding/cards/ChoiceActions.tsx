'use client';

import { useRevision } from '../RevisionContext';
import { useId, useRef, useState } from 'react';
import { ArrowRight, PencilSimple, X } from '@phosphor-icons/react';
import { Button } from '@/components/ui/Button';
import { CHOICE_CONTEXT_MAX } from '@/lib/onboarding/answer';
import { wordCount } from '@/lib/utils';
import type { OpenTextAnswer } from '@/types';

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

  return <div className="choice-actions">
    <button type="button" aria-expanded={open} aria-controls={id} disabled={submitting} onClick={() => {
      if (!open) {
        setOnlyText(!ready);
        requestAnimationFrame(() => field.current?.focus());
      }
      setOpen(!open);
    }}>
      {open ? <><X size={17} /> Quitar el texto</> : <><PencilSimple size={18} />
        {text ? 'Recuperar mi texto' : ready ? 'Agregar contexto' : 'Responder con mis palabras'}</>}
    </button>
    <div className="choice-note" id={id} hidden={!open}>
      {open && <>
        <label htmlFor={id + '-field'}>{replacing ? '¿Cómo lo dirías vos?' : '¿Qué cambia según la situación?'}</label>
        <textarea id={id + '-field'} ref={field} value={draft} readOnly={submitting} rows={3}
          aria-describedby={id + '-hint'} maxLength={CHOICE_CONTEXT_MAX}
          placeholder="Podés contar qué pasó o cuándo actuarías distinto…"
          onChange={event => setDraft(event.target.value)} />
        {ready && <label className="choice-only"><input type="checkbox" checked={onlyText} disabled={submitting}
          onChange={event => setOnlyText(event.target.checked)} /> Usar solo mi texto, sin mi selección</label>}
        <div className="choice-hint">
          <p id={id + '-hint'}>{replacing
            ? 'Escribí al menos 6 palabras. Se usa como respuesta libre para la IA y el modelo experimental.'
            : 'La IA recibe tu elección y la aclaración para la lectura. Ninguna de las dos cambia los promedios ni se usa en el modelo experimental.'}</p>
          <span>{draft.length} / {CHOICE_CONTEXT_MAX}</span>
        </div>
      </>}
    </div>
    <Button variant="primary" type="button" size="lg" onClick={continueWithAnswer} disabled={!canSend} loading={submitting}>
      Continuar <ArrowRight size={18} weight="bold" />
    </Button>
  </div>;
}
