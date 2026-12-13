'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useMotionPaused } from '@/components/motion/AmbientMotion';
import { MessageBubble } from './MessageBubble';
import type { MessageRole, PersonalContext } from '@/types';

interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  streaming?: boolean;
}

interface ChatThreadProps {
  messages: ChatMessage[];
  reportDetail?: ReactNode;
  hideDefaultGreeting?: boolean;
  context?: PersonalContext;
}

export function ChatThread({
  messages,
  reportDetail,
  context,
  hideDefaultGreeting = false,
}: ChatThreadProps) {
  const [open, setOpen] = useState<string | null>(null);
  const paused = useMotionPaused();
  const bottomRef = useRef<HTMLDivElement>(null);

  const latest = messages.at(-1)?.id;
  const followed = useRef<{ id: string | undefined; top: number } | null>(null);
  useEffect(() => { setOpen(null); }, [messages.length, latest]);
  useEffect(() => {
    if (messages.length === 0) return;
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const frame = bottomRef.current?.closest('.chat-messages');
    if (!frame) return;
    // Once someone scrolls up to an earlier message, incoming chunks must
    // not pull them back down. A new turn starts a new follow position.
    const previous = followed.current;
    if (previous && previous.id === latest && frame.scrollTop + 12 < previous.top) return;
    const last = bottomRef.current?.previousElementSibling;
    // Keep the start of a long reply in view, especially in the smaller Hoy pane.
    const start = last?.classList.contains('message-reply')
      ? Math.max(0, last.getBoundingClientRect().top - frame.getBoundingClientRect().top + frame.scrollTop - 10)
      : frame.scrollHeight;
    const top = Math.max(0, Math.min(start, frame.scrollHeight - frame.clientHeight));
    frame.scrollTo?.({ top, behavior:paused || reducedMotion || messages.at(-1)?.streaming ? 'instant' : 'smooth' });
    followed.current = { id: latest, top };
  }, [latest, messages, paused]);

  return (
    <div className="flex flex-col gap-5">
      {messages.length === 0 && !hideDefaultGreeting && (
        <MessageBubble
          role="assistant"
          content="Hola. ¿En qué estás pensando hoy?"
        />
      )}
      {messages.map((m) => (
        <MessageBubble
          key={m.id}
          role={m.role}
          content={m.content}
          expanded={open === m.id}
          onExpand={value => setOpen(value ? m.id : null)}
          context={context}
          reportDetail={reportDetail}
          streaming={m.streaming}
        />
      ))}
      <div ref={bottomRef} />
    </div>
  );
}
