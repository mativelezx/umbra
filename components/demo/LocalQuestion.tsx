'use client';

import { useId, useRef, useState } from 'react';
import { ArrowUp } from '@phosphor-icons/react';
import { CrisisCard } from '@/components/chat/CrisisCard';
import { crisisResources } from '@/lib/chat/crisis-resources';
import { guidedTopic } from '@/lib/demo/local-intent';
import styles from './LocalQuestion.module.css';

type Topic = ReturnType<typeof guidedTopic>;
type Lookup = { text: string; topic: Topic };

export function useLocalQuestion() {
  const [query, setQuery] = useState<Lookup | null>(null);
  function submit(text: string) {
    const topic = guidedTopic(text);
    setQuery({ text: topic === 'pause' ? '' : text, topic });
  }
  return { query, submit, clear: () => setQuery(null) };
}

/** What the person typed, in their colour, with the prepared question it
 * matched. The text is never used as a source or sent to a model. */
export function AskedQuestion({ query, match }: { query: Lookup | null; match?: string }) {
  if (query?.topic === 'pause') return <CrisisCard resources={crisisResources()} severity="high" local />;
  return <div role="status">{query && <div className={styles.asked}>
    <p>{query.text}</p>
    <span>{match ? `Pregunta relacionada · ${match}` : 'Este ejemplo no tiene una respuesta para eso. Podés elegir uno de los temas de arriba.'}</span>
  </div>}</div>;
}

/** The line to write on, as in the chat with an account. */
export function LocalQuestion({ submit, hint }: { submit: (text: string) => void; hint: string }) {
  const [draft, setDraft] = useState('');
  const input = useRef<HTMLTextAreaElement>(null);
  const id = useId();
  return <div className={styles.lookup}>
    <form className={styles.line} onSubmit={event => {
      event.preventDefault();
      if (!draft.trim()) return;
      submit(draft.trim());
      setDraft('');
      input.current?.focus({ preventScroll: true });
    }}>
      <textarea rows={1} aria-label="Tu pregunta" aria-describedby={id} autoComplete="off" maxLength={600} ref={input}
        placeholder="Escribí una pregunta…" value={draft} onChange={event => setDraft(event.target.value)}
        onKeyDown={event => {
          if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault();
            event.currentTarget.form?.requestSubmit();
          }
        }} />
      <button type="submit" aria-label="Hacer pregunta" disabled={!draft.trim()}><ArrowUp size={20} aria-hidden="true" /></button>
    </form>
    <p id={id}>{hint}</p>
  </div>;
}
