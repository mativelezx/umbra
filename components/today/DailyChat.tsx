'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { ArrowBendDownRight, ArrowsOutSimple, Plus } from '@phosphor-icons/react';
import { WorkspaceLink as Link } from '@/components/layout/WorkspaceLink';

/** In Hoy the conversation is only a line to write on until something is
 * said. Then it opens beside the activity; earlier chats live in Chat. */
export function DailyRoom({ empty, onNew, children }: { empty: boolean; onNew: () => void; children: ReactNode }) {
  const room = useRef<HTMLDivElement>(null);
  const opened = useRef(empty);
  useEffect(() => {
    // On a phone the conversation opens below the activity: bring it up.
    if (opened.current && !empty && window.innerWidth < 1024) {
      const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      room.current?.closest('section')?.scrollIntoView?.({ block: 'start', behavior: calm ? 'instant' : 'smooth' });
    }
    opened.current = empty;
  }, [empty]);
  return <div ref={room} className="daily-stream" data-empty={empty}>
    {!empty && <header className="daily-bar">
      <h2>Chat</h2>
      <button type="button" onClick={onNew}><Plus size={17} aria-hidden="true" /> Nueva charla</button>
      <Link href="/chat" aria-label="Abrir chat completo" title="Abrir chat completo"><ArrowsOutSimple size={19} aria-hidden="true" /></Link>
    </header>}
    <div className="chat-reading-surface">{children}</div>
  </div>;
}

// Without quotation marks: the grounding check reserves them for the person's own answers.
export const triedDraft = (activity: string) => `Probé esta actividad: ${activity}. Lo que me llamó la atención fue `;

export function DailySuggestion({ activity, finished, pick }: { activity?: string; finished?: boolean; pick: (draft: string) => void }) {
  if (!activity) return null;
  const draft = finished ? triedDraft(activity) : `Quiero hablar de esta actividad: ${activity}. `;
  return <button className="daily-suggestion" type="button" onClick={() => pick(draft)}>
    <ArrowBendDownRight size={17} aria-hidden="true" /> {finished ? 'Contar cómo me fue' : 'Hablar de esta actividad'}
  </button>;
}
