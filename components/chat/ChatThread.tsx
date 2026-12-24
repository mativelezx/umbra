'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ChatText, User } from '@phosphor-icons/react';
import { MessageBubble } from './MessageBubble';
import { splitReply } from '@/lib/chat/attribution';
import type { ReplyStep } from './ReplyProgress';
import type { MessageRole, PersonalContext } from '@/types';

interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  streaming?: boolean;
  step?: ReplyStep;
  /** Set while a repeated answer has no stored origin yet. */
  usesHistory?: boolean;
}

interface ChatThreadProps {
  messages: ChatMessage[];
  reportDetail?: ReactNode;
  hideDefaultGreeting?: boolean;
  context?: PersonalContext;
  /** Ask the same question with the other setting. */
  onRepeat?: (question: string, useHistory: boolean) => void;
}

function origin(message: ChatMessage): 'history' | 'message' | null {
  const { basis } = splitReply(message.content);
  if (basis) return basis === 'isolated' ? 'message' : 'history';
  return message.usesHistory === undefined ? null : message.usesHistory ? 'history' : 'message';
}

type Row = { kind: 'single'; message: ChatMessage } | { kind: 'pair'; question: ChatMessage; answers: [ChatMessage, ChatMessage] };

/** The same question answered with and without the interview reads as one
 * comparison. It is derived from the saved text, so it survives a reload. */
export function threadRows(messages: ChatMessage[]): Row[] {
  const rows: Row[] = [];
  for (let i = 0; i < messages.length; i++) {
    const [question, first, again, second] = messages.slice(i, i + 4);
    if (second && question.role === 'user' && first.role === 'assistant' && again.role === 'user' && second.role === 'assistant'
      && question.content.trim() === again.content.trim()) {
      const origins = [origin(first), origin(second)];
      if (origins[0] && origins[1] && origins[0] !== origins[1]) {
        rows.push({ kind: 'pair', question, answers: [first, second] });
        i += 3;
        continue;
      }
    }
    rows.push({ kind: 'single', message: messages[i] });
  }
  return rows;
}

export function ChatThread({
  messages,
  reportDetail,
  context,
  onRepeat,
  hideDefaultGreeting = false,
}: ChatThreadProps) {
  const [open, setOpen] = useState<string | null>(null);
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
    const start = last?.matches('.message-reply, .chat-compare')
      ? Math.max(0, last.getBoundingClientRect().top - frame.getBoundingClientRect().top + frame.scrollTop - 10)
      : frame.scrollHeight;
    const top = Math.max(0, Math.min(start, frame.scrollHeight - frame.clientHeight));
    frame.scrollTo?.({ top, behavior:reducedMotion || messages.at(-1)?.streaming ? 'instant' : 'smooth' });
    followed.current = { id: latest, top };
  }, [latest, messages]);

  const rows = threadRows(messages);
  const last = messages.at(-1);
  const asked = messages.at(-2);
  // Offer the other setting once, on the latest finished answer.
  const repeatable = rows.at(-1)?.kind === 'single' && last?.role === 'assistant' && !last.streaming && asked?.role === 'user'
    ? origin(last) : null;
  const bubble = (m: ChatMessage, compared = false) => <MessageBubble
    key={m.id}
    role={m.role}
    content={m.content}
    expanded={open === m.id}
    onExpand={value => setOpen(value ? m.id : null)}
    context={context}
    reportDetail={reportDetail}
    streaming={m.streaming}
    step={m.step}
    usesHistory={m.usesHistory}
    compared={compared}
    onRepeat={onRepeat && repeatable && asked && m === last ? () => onRepeat(asked.content, repeatable === 'message') : undefined}
    repeatWithHistory={repeatable === 'message'}
  />;

  return (
    <div className="flex flex-col gap-5">
      {messages.length === 0 && !hideDefaultGreeting && (
        <MessageBubble
          role="assistant"
          content="Hola. ¿En qué estás pensando hoy?"
        />
      )}
      {rows.map(row => row.kind === 'single' ? bubble(row.message) : <section key={row.question.id} className="chat-compare"
        aria-label="La misma pregunta, con y sin tu historia">
        {bubble(row.question)}
        <div className="chat-compare-answers">{row.answers.map(answer => <div key={answer.id} data-origin={origin(answer)}>
          <h3>{origin(answer) === 'history' ? <><User size={17} weight="fill" aria-hidden="true" />Con mi historia</>
            : <><ChatText size={17} weight="fill" aria-hidden="true" />Solo mi mensaje</>}</h3>
          {bubble(answer, true)}
        </div>)}</div>
      </section>)}
      <div ref={bottomRef} />
    </div>
  );
}
