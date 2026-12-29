'use client';

import { useEffect, useImperativeHandle, useRef, useState, type Dispatch, type Ref, type SetStateAction } from 'react';
import { ArrowCounterClockwise, Books, ChatCircleText, Footprints, Lightbulb, PencilSimple } from '@phosphor-icons/react';
import { ChatContext } from '@/components/context/ChatContext';
import { HistoryPanel } from '@/components/context/HistoryPanel';
import { ChatThread } from '@/components/chat/ChatThread';
import { ChatInput } from '@/components/chat/ChatInput';
import { CrisisBanner } from '@/components/chat/CrisisBanner';
import { CrisisCard } from '@/components/chat/CrisisCard';
import type { ReplyStep } from '@/components/chat/ReplyProgress';
import { DailyRoom, DailySuggestion } from '@/components/today/DailyChat';
import { ConversationIndex } from '@/components/chat/ConversationsSidebar';
import { ConversationRoom, ChatWelcome, ModePicker } from '@/components/chat/ConversationRoom';
import { useViewPreference } from '@/components/layout/WorkspaceViews';
import { ExampleScaleEvidence } from './ExampleScaleEvidence';
import { needsPause } from '@/lib/demo/local-intent';
import { answerSample, type LocalFocus } from '@/lib/demo/local-dialogue';
import { basisMark, repeatsIsolatedQuestion, splitReply, unlinkedReply } from '@/lib/chat/attribution';
import { crisisResources, type CrisisResource } from '@/lib/chat/crisis-resources';
import type { DailyTalk, PersonalContext, ReflectionReview } from '@/types';
import styles from './Example.module.css';

type Turns = Array<{
  id: string;
  role: 'user' | 'assistant';
  content: string;
  streaming?: boolean;
  step?: ReplyStep;
  usesHistory?: boolean;
}>;

export interface ExampleThread {
  key: number;
  title?: string;
  tag?: string;
  preloaded?: boolean;
  messages: Turns;
  focus?: LocalFocus;
}

export interface ExampleConversation extends ExampleThread {
  enabled: boolean;
  previous: ExampleThread[];
  paused?: boolean;
  crisis?: { severity: string; resources: CrisisResource[]; extraMessage?: string };
  draft?: string;
}

interface Failure {
  text: string;
  retry?: { label: string; message: string; withContext: boolean; fresh: boolean };
}

export function ExampleChat({
  context,
  reviewState = 'unreviewed',
  conversation,
  onChange,
  onHistory,
  onReview,
  daily,
  talk,
  activity,
  finished,
}: {
  context: PersonalContext;
  reviewState?: ReflectionReview;
  conversation: ExampleConversation;
  onChange: Dispatch<SetStateAction<ExampleConversation>>;
  onHistory: (enabled: boolean) => void;
  onReview: (value: ReflectionReview) => void;
  daily: boolean;
  talk?: Ref<DailyTalk>;
  activity?: string;
  finished?: boolean;
}) {
  const { messages, enabled, previous, key, focus } = conversation;
  const [mode, setMode] = useViewPreference('chatMode', 'guide');
  const [composer, resetComposer] = useState(0);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<Failure | null>(null);
  const [localFallback, setLocalFallback] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => {
    abortRef.current?.abort();
    abortRef.current = null;
  }, []);

  const offlineFile = typeof window !== 'undefined' && window.location.protocol === 'file:';
  const prompts = !enabled ? [] : context.interview === 'available' ? [
    { label: 'Una decisión pendiente', text: '¿Cómo suelo decidir entre dos opciones?', Icon: Lightbulb },
    { label: 'Empezar el boceto', text: 'Me cuesta empezar el boceto, ¿cómo lo pruebo?', Icon: Footprints },
    { label: 'Volver a lo que escribí', text: '¿Y lo que escribí?', Icon: PencilSimple },
  ] : [{ label: 'Mi cuestionario', text: '¿Qué aporta el cuestionario?', Icon: Books }];

  const threads: ExampleThread[] = [
    ...(messages.length ? [{ key, title: conversation.title, tag: conversation.tag, preloaded: conversation.preloaded, messages, focus }] : []),
    ...previous,
  ];
  const thesisComparison = previous.find(thread => thread.key === -1);

  function answerLocally(text: string, withContext: boolean, baseMessages: Turns, fresh: boolean) {
    if (needsPause(text)) {
      onChange(current => ({
        ...current,
        paused: true,
        crisis: { severity: 'high', resources: crisisResources() },
        draft: '',
        focus: undefined,
      }));
      return;
    }
    const answer = answerSample(text, context, withContext, mode, !fresh && withContext === enabled ? focus : undefined);
    const cited = splitReply(answer.content).ids.length > 0;
    const content = cited ? answer.content : fresh && withContext ? unlinkedReply()
      : answer.content + basisMark(withContext ? 'uncited' : 'isolated');
    onChange(current => ({
      ...current,
      enabled: withContext,
      draft: '',
      focus: answer.focus,
      messages: [
        ...baseMessages,
        { id: `${key}-q-${baseMessages.length}`, role: 'user', content: text },
        { id: `${key}-a-${baseMessages.length}`, role: 'assistant', content },
      ],
    }));
  }

  async function ask(text: string, withContext = enabled, fresh = false, again = false) {
    if (conversation.paused || !text.trim() || abortRef.current) return;
    setError(null);
    const cleanMessages = again && messages.at(-1)?.role === 'user' ? messages.slice(0, -1) : messages;
    fresh = fresh || (withContext && repeatsIsolatedQuestion(cleanMessages, text));

    if (offlineFile) {
      answerLocally(text, withContext, cleanMessages, fresh);
      return;
    }

    const userMsgId = `${key}-q-${Date.now()}`;
    const assistantMsgId = `${key}-a-${Date.now()}`;
    const historyPayload = fresh
      ? []
      : cleanMessages
          .filter(m => !m.streaming && m.content.trim())
          .slice(-10)
          .map(m => ({ role: m.role, content: m.content }));

    setSending(true);
    onChange(current => ({
      ...current,
      enabled: withContext,
      draft: '',
      focus: undefined,
      messages: [
        ...cleanMessages,
        { id: userMsgId, role: 'user', content: text },
        { id: assistantMsgId, role: 'assistant', content: '', streaming: true, step: 'reviewing', usesHistory: withContext },
      ],
    }));

    const controller = new AbortController();
    abortRef.current = controller;

    const advance = (step: ReplyStep) => {
      onChange(current => ({
        ...current,
        messages: current.messages.map(m => (m.id === assistantMsgId ? { ...m, step } : m)),
      }));
    };

    try {
      const res = await fetch('/api/demo/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          useContext: withContext,
          fresh,
          mode,
          review: reviewState,
          profileVersion: context.updatedAt,
          history: historyPayload,
        }),
        signal: controller.signal,
      });
      if (abortRef.current !== controller) return;

      const contentType = res.headers.get('content-type') ?? '';
      if (!contentType.includes('text/event-stream')) {
        const data = (await res.json().catch(() => ({}))) as {
          error?: string;
          severity?: string;
          resources?: CrisisResource[];
          message?: string;
        };
        if (abortRef.current !== controller) return;

        if (data.error === 'crisis') {
          onChange(current => ({
            ...current,
            paused: true,
            crisis: {
              severity: data.severity ?? 'high',
              resources: data.resources ?? crisisResources(),
              extraMessage: data.message,
            },
            draft: data.severity === 'classifier_error' ? text : '',
            messages: cleanMessages,
          }));
          return;
        }

        if (data.error === 'ai_unavailable' || res.status === 503) {
          setLocalFallback(true);
          answerLocally(text, withContext, cleanMessages, fresh);
          return;
        }

        if (data.error === 'rate_limited') {
          setError({ text: 'Llegamos al límite temporal de consultas en vivo. Probá de nuevo en unos minutos.' });
          onChange(current => ({ ...current, draft: text, messages: cleanMessages }));
          resetComposer(value => value + 1);
          return;
        }

        throw new Error(data.error ?? 'stream_error');
      }

      if (!res.ok || !res.body) throw new Error('stream_unavailable');
      setLocalFallback(false);
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = '';
      let completed = false;
      let receivedText = false;

      try {
        while (!completed) {
          const { done, value } = await reader.read();
          if (abortRef.current !== controller) return;
          if (done) break;
          buf += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');
          const lines = buf.split('\n\n');
          buf = lines.pop() ?? '';
          for (const line of lines) {
            if (!line.startsWith('data: ')) continue;
            const parsed: unknown = JSON.parse(line.slice(6));
            if (!parsed || typeof parsed !== 'object') throw new Error('invalid_stream_event');
            const event = parsed as Record<string, unknown>;
            if (event.type === 'start') {
              advance('writing');
            } else if (event.type === 'status' && (event.step === 'checking' || event.step === 'rewriting')) {
              advance(event.step);
            } else if (event.type === 'text' && typeof event.chunk === 'string') {
              const chunk = event.chunk;
              receivedText ||= chunk.trim().length > 0;
              onChange(current => ({
                ...current,
                messages: current.messages.map(m =>
                  m.id === assistantMsgId ? { ...m, content: m.content + chunk } : m,
                ),
              }));
            } else if (event.type === 'done') {
              if (!receivedText) throw new Error('empty_stream');
              completed = true;
              onChange(current => ({
                ...current,
                messages: current.messages.map(m =>
                  m.id === assistantMsgId ? { ...m, streaming: false } : m,
                ),
              }));
              break;
            } else if (event.type === 'error') {
              throw new Error(event.message === 'invalid_attribution' ? 'invalid_attribution' : 'stream_error');
            }
          }
        }
        if (!completed) throw new Error('incomplete_stream');
      } finally {
        await reader.cancel().catch(() => undefined);
        reader.releaseLock();
      }
    } catch (e) {
      if (abortRef.current !== controller || controller.signal.aborted || (e instanceof Error && e.name === 'AbortError')) {
        return;
      }
      const cause = e instanceof Error ? e.message : '';
      setError({
        text:
          cause === 'invalid_attribution'
            ? 'La respuesta citaba algo que no está en la entrevista de Ana, así que no la mostramos.'
            : 'No llegó la respuesta de la IA. Tu pregunta sigue acá.',
        retry: { label: 'Intentar de nuevo', message: text, withContext, fresh },
      });
      onChange(current => ({
        ...current,
        messages: current.messages.filter(m => m.id !== assistantMsgId),
      }));
    } finally {
      if (abortRef.current === controller) {
        setSending(false);
        abortRef.current = null;
      }
    }
  }

  function prepare(draft: string) {
    onChange(current => ({ ...current, draft }));
    resetComposer(value => value + 1);
    requestAnimationFrame(() => document.getElementById('chat-input')?.focus({ preventScroll: true }));
  }

  function openThread(thread?: ExampleThread) {
    abortRef.current?.abort();
    abortRef.current = null;
    setSending(false);
    setError(null);
    if (thread) {
      onChange({
        ...thread,
        enabled,
        paused: false,
        crisis: undefined,
        previous: threads.filter(t => t.key !== thread.key),
      });
    } else {
      const nextKey = Math.max(0, key, ...threads.map(t => t.key)) + 1;
      onChange({ enabled, messages: [], key: nextKey, previous: threads });
    }
  }

  function reset() {
    abortRef.current?.abort();
    abortRef.current = null;
    setSending(false);
    setError(null);
    const nextKey = Math.max(0, key, ...previous.map(t => t.key)) + 1;
    onChange({ enabled, messages: [], previous, key: nextKey });
  }

  const control = (
    <ChatContext
      context={context}
      enabled={enabled}
      onEnable={onHistory}
      onExampleReview={onReview}
      busy={sending}
    />
  );
  const empty = !messages.length && !conversation.paused;
  const entries = threads.map(thread => ({
    id: String(thread.key),
    title: thread.title ?? thread.messages[0]?.content.slice(0, 100) ?? 'Conversación',
    preview: [thread.tag, ...thread.messages.filter(m => m.role === 'user').map(m => m.content)].filter(Boolean).join(' '),
    createdAt: '',
    lastMessageAt: '',
    messageCount: thread.messages.length,
  }));

  useImperativeHandle(talk, () => ({ ask: text => void ask(text), draft: prepare }));

  const thread = conversation.paused ? (
    <CrisisCard
      resources={conversation.crisis?.resources ?? crisisResources()}
      severity={conversation.crisis?.severity ?? 'high'}
      extraMessage={conversation.crisis?.extraMessage}
      local={offlineFile || localFallback}
      onReviewDraft={
        conversation.crisis?.severity === 'classifier_error'
          ? () => onChange(current => ({ ...current, paused: false, crisis: undefined }))
          : undefined
      }
    />
  ) : (
    <>
      <div className="chat-messages" role="region" aria-label="Mensajes de la conversación" aria-live="polite" tabIndex={0} hidden={daily && empty}>
        {empty && !daily && <ChatWelcome />}
        <ChatThread
          key={key}
          messages={messages}
          context={context}
          reportDetail={<ExampleScaleEvidence />}
          hideDefaultGreeting
          onRepeat={!sending ? (question, withHistory) => {
            onHistory(withHistory);
            void ask(question, withHistory, true);
          } : undefined}
        />
      </div>
      {error && (
        <div role="alert" className="chat-error">
          <p>{error.text}</p>
          {error.retry && (
            <button
              type="button"
              disabled={sending}
              onClick={() => {
                const { message, withContext, fresh } = error.retry!;
                void ask(message, withContext, fresh, true);
              }}
            >
              {error.retry.label}
            </button>
          )}
        </div>
      )}
      <ChatInput
        draftScope={[key, context.updatedAt, composer].join('-')}
        onSend={text => void ask(text)}
        initialDraft={conversation.draft}
        onDraft={draft => onChange(current => ({ ...current, draft }))}
        disabled={sending}
        controls={<>{control}<ModePicker value={mode} onChange={setMode} /></>}
        suggestions={pick =>
          daily
            ? enabled && !empty && !messages.some(m => activity && m.content.includes(activity)) && (
                <DailySuggestion activity={activity} finished={finished} pick={pick} />
              )
            : empty && (
                <div className="chat-shortcuts" role="group" aria-label="Preguntas del ejemplo">
                  {thesisComparison && (
                    <button type="button" onClick={() => openThread(thesisComparison)}>
                      <ChatCircleText size={18} aria-hidden="true" />
                      Ver comparación de la tesis
                    </button>
                  )}
                  {prompts.map(item => {
                    const Icon = item.Icon;
                    return (
                      <button type="button" key={item.label} onClick={() => pick(item.text)}>
                        <Icon size={18} aria-hidden="true" />
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              )
        }
      />
      {daily && (
        <>
          <p className={styles.local}>
            {offlineFile || localFallback
              ? 'Ejemplo sin conexión. Responde con reglas sobre el caso de Ana.'
              : 'Cuenta ficticia de Ana · IA en vivo con sus respuestas y charlas de la tesis precargadas.'}
          </p>
          <CrisisBanner />
        </>
      )}
    </>
  );

  if (daily) return <DailyRoom empty={empty} onNew={() => openThread()}>{thread}</DailyRoom>;
  const latest = messages.at(-1);
  return (
    <ConversationRoom
      empty={empty}
      example
      exampleBadge={offlineFile || localFallback ? 'Ejemplo de Ana · Sin conexión' : 'Ejemplo de Ana · IA en vivo'}
      onNew={() => openThread()}
      memory={
        <HistoryPanel
          example
          context={context}
          enabled={enabled}
          onEnable={onHistory}
          cited={latest?.role === 'assistant' && !latest.streaming ? splitReply(latest.content).ids : []}
        />
      }
      actions={
        !empty && (
          <button type="button" title="Reiniciar chat" aria-label="Reiniciar chat" onClick={reset}>
            <ArrowCounterClockwise size={22} aria-hidden="true" />
          </button>
        )
      }
      history={close => (
        <ConversationIndex
          entries={entries}
          activeConversationId={String(key)}
          example
          onNewChat={() => {
            close();
            openThread();
          }}
          onSelect={id => {
            close();
            openThread(threads.find(thread => String(thread.key) === id));
          }}
        />
      )}
    >
      {thread}
    </ConversationRoom>
  );
}
