'use client';

import { ChatWelcome, ConversationRoom, ModePicker } from './ConversationRoom';
import { useViewPreference, useWorkspaceDraft } from '@/components/layout/WorkspaceViews';
import { DailyRoom, DailySuggestion } from '@/components/today/DailyChat';
import { GenerationNotice } from '@/components/ui/GenerationNotice';
import { StepDetails } from '@/components/ui/StepDetails';
import { LOW_QUOTA, quotaResetPhrase } from '@/lib/chat/quota';
import type { ReplyStep } from './ReplyProgress';

import { useCallback, useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { CrisisBanner } from '@/components/chat/CrisisBanner';
import { ChatThread } from '@/components/chat/ChatThread';
import { ChatInput } from '@/components/chat/ChatInput';
import { CrisisCard } from '@/components/chat/CrisisCard';
import { ChatContext } from '@/components/context/ChatContext';
import { HistoryPanel } from '@/components/context/HistoryPanel';
import { repeatsIsolatedQuestion, splitReply } from '@/lib/chat/attribution';
import { ProfileContextPill } from '@/components/chat/ProfileContextPill';
import { QuickPromptChips } from '@/components/chat/QuickPromptChips';
import { ConversationsSidebar } from '@/components/chat/ConversationsSidebar';
import type { CrisisResource } from '@/lib/chat/crisis-resources';
import type { Archetype, BigFive, DailyTalk, JungFunctions, PersonalContext, MessageRole } from '@/types';
import type { PerDimensionStatus } from '@/lib/profile/dimension-display';

interface Message {
  id: string;
  role: MessageRole;
  content: string;
  streaming?: boolean;
  step?: ReplyStep;
  usesHistory?: boolean;
}

/** What a person can do about a failed turn. The question is never lost. */
interface Failure {
  text: string;
  /** fresh: the question was being compared, so the retry must leave the earlier answer out too. */
  retry?: { label: string; message: string; newChat?: boolean; fresh?: boolean };
}

interface CrisisState {
  severity: string;
  resources: CrisisResource[];
  extraMessage?: string;
}

export interface ChatShellProfile {
  firstName: string | null;
  archetype: Archetype;
  bigFive?: BigFive;
  context?: PersonalContext;
  jungFunctions?: JungFunctions;
  perDimensionStatus?: PerDimensionStatus;
}

interface ChatShellProps {
  profile: ChatShellProfile | null;
  daily?: boolean;
  /** Lets the proposal of the day start or prepare a message here. */
  talk?: Ref<DailyTalk>;
  activity?: string;
  finished?: boolean;
}

export function ChatShell({ profile, daily = false, talk, activity, finished }: ChatShellProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [sending, setSending] = useState(false);
  const [historyRevision, setHistoryRevision] = useState(0);
  const [conversationId, setConversationId] = useViewPreference('activeConversation', null);
  const resume = useRef(conversationId);
  const [reviewDraft, setReviewDraft] = useState('');
  const [crisis, setCrisis] = useState<CrisisState | null>(null);
  const [error, setError] = useState<Failure | null>(null);
  const [quota, setQuota] = useState<number | null>(null);
  const [loadingConversation, setLoadingConversation] = useState(false);
  const [autonomyMode, setAutonomyMode] = useViewPreference('chatMode', 'guide');
  const [useContext, setUseContext] = useViewPreference('chatContext', true);
  const draft = useWorkspaceDraft();
  // The draft stays when the history is turned on or off: what is written in
  // the box is what the person chose to send. A stale one must not reappear
  // if a previous conversation or interview is selected later.
  const scope = JSON.stringify([profile?.context?.profileId, profile?.context?.updatedAt, conversationId]);
  useEffect(() => {
    if (draft.current && draft.current.scope !== scope) draft.current = null;
  }, [draft, scope]);
  const [composer, resetComposer] = useState(0);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => {
    abortRef.current?.abort();
    abortRef.current = null;
  }, []);

  /**
   * Load a historical conversation's messages into state. Called from
   * the sidebar when the user picks a past conversation. Aborts any
   * in-flight stream and resets crisis + error before swapping.
   */
  const handleSelectConversation = useCallback(async (id: string) => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    setReviewDraft('');
    setCrisis(null);
    setError(null);
    setSending(false);
    setLoadingConversation(true);
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const res = await fetch(`/api/chat/conversations/${id}`, { signal: controller.signal });
      if (abortRef.current !== controller) return;
      if (!res.ok) {
        if (resume.current === id) setConversationId(null);
        setError({ text: 'No pudimos abrir esta conversación. Elegila de nuevo en el historial.' });
        return;
      }
      const envelope = (await res.json()) as {
        ok?: boolean;
        data?: {
          id: string;
          messages: Array<{
            id: string;
            role: MessageRole;
            content: string;
          }>;
        };
      };
      const payload = envelope.data;
      if (abortRef.current !== controller) return;
      if (!payload || payload.id !== id || !Array.isArray(payload.messages)) throw new Error('missing_conversation');
      if (id !== resume.current) draft.current = null;
      setConversationId(payload.id);
      setMessages(
        payload.messages.map((m) => ({
          id: m.id,
          role: m.role,
          content: m.content,
        })),
      );
    } catch {
      if (abortRef.current !== controller || controller.signal.aborted) return;
      if (resume.current === id) setConversationId(null);
      setError({ text: 'No pudimos abrir esta conversación. Revisá tu conexión y elegila de nuevo.' });
    } finally {
      if (abortRef.current === controller) {
        resume.current = null;
        setLoadingConversation(false);
        abortRef.current = null;
      }
    }
  }, [draft, setConversationId]);

  // Re-check ownership on navigation. Never infer past answers from a local id.
  useEffect(() => {
    if (resume.current) void handleSelectConversation(resume.current);
  }, [handleSelectConversation]);

  /**
   * Start a fresh chat. Clears conversationId, messages, crisis state
   * and any error — the next send() will trigger a new conversation
   * server-side, and its id will come back in the SSE 'start' event.
   */
  const handleNewChat = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    resume.current = null;
    draft.current = null;
    resetComposer(value => value + 1);
    setConversationId(null);
    setSending(false);
    setLoadingConversation(false);
    setMessages([]);
    setReviewDraft('');
    setCrisis(null);
    setError(null);
  }, [draft, setConversationId]);

  /** Put an unsent message back in the composer, which stays mounted. */
  function restore(message: string) {
    setReviewDraft(message);
    resetComposer(value => value + 1);
  }

  /** Prepare text the person asked for and leave the cursor ready to edit it. */
  function prepare(text: string) {
    draft.current = null;
    restore(text);
    requestAnimationFrame(() => document.getElementById('chat-input')?.focus({ preventScroll: true }));
  }

  async function handleSend(message: string, options: { useContext?: boolean; fresh?: boolean; newChat?: boolean; again?: boolean } = {}) {
    if (crisis || abortRef.current) return;
    const withContext = options.useContext ?? useContext;
    const fresh = options.fresh || (!options.newChat && !!profile?.context && withContext && repeatsIsolatedQuestion(messages, message));
    setReviewDraft('');
    setSending(true);
    setError(null);

    const userMsg: Message = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: message,
    };
    const assistantMsgId = `a-${Date.now()}`;
    setMessages((prev) => [
      // A retry replaces the unanswered question instead of repeating it.
      ...(options.again && prev.at(-1)?.role === 'user' ? prev.slice(0, -1) : prev),
      userMsg,
      { id: assistantMsgId, role: 'assistant', content: '', streaming: true, step: 'reviewing',
        usesHistory: profile?.context ? withContext : undefined },
    ]);

    const advance = (step: ReplyStep) => setMessages(prev => prev.map(m => m.id === assistantMsgId ? { ...m, step } : m));
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversationId: options.newChat ? undefined : conversationId ?? undefined,
          message,
          mode: autonomyMode,
          ...(fresh ? { fresh: true } : {}),
          ...(profile?.context ? { useContext: withContext, profileVersion: withContext ? profile.context.updatedAt : undefined } : {}),
        }),
        signal: controller.signal,
      });
      if (abortRef.current !== controller) return;

      // Handle non-streaming error responses (crisis, rate limit, etc.)
      const contentType = res.headers.get('content-type') ?? '';
      if (!contentType.includes('text/event-stream')) {
        const data = await res.json();
        if (abortRef.current !== controller) return;
        if (data.error === 'crisis') {
          setCrisis({
            severity: data.severity,
            resources: data.resources,
            extraMessage: data.message,
          });
          if (data.severity === 'classifier_error') setReviewDraft(message);
          setMessages(prev => prev.filter(m => m.id !== assistantMsgId && m.id !== userMsg.id));
          return;
        }
        if (data.error === 'rate_limited') {
          setError({ text: `Llegaste al límite de uso de hoy. Se renueva ${quotaResetPhrase()}.` });
          restore(message);
          setMessages(prev => prev.filter(m => m.id !== assistantMsgId && m.id !== userMsg.id));
          return;
        }
        if (data.error === 'conversation_closed') {
          setError({ text: 'Esta conversación se cerró después de 45 minutos sin mensajes. La podés leer cuando quieras.',
            retry: { label: 'Seguir en un chat nuevo', message, newChat: true } });
          setMessages(prev => prev.filter(m => m.id !== assistantMsgId && m.id !== userMsg.id));
          return;
        }
        if (data.error === 'session_expired') {
          setError({ text: 'Tu sesión se cerró. Volvé a entrar para seguir.' });
          restore(message);
          setMessages(prev => prev.filter(m => m.id !== assistantMsgId && m.id !== userMsg.id));
          return;
        }
        throw new Error(data.error ?? 'unknown');
      }

      // Stream handling
      if (!res.ok || !res.body) throw new Error('stream_unavailable');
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
            if (event.type === 'start' && typeof event.conversationId === 'string') {
              setConversationId(event.conversationId);
              setQuota(typeof event.quota === 'number' ? event.quota : null);
              advance('writing');
            } else if (event.type === 'status' && (event.step === 'checking' || event.step === 'rewriting')) {
              advance(event.step);
            } else if (event.type === 'text' && typeof event.chunk === 'string') {
              const chunk = event.chunk;
              receivedText ||= chunk.trim().length > 0;
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantMsgId
                    ? { ...m, content: m.content + chunk }
                    : m,
                ),
              );
            } else if (event.type === 'done') {
              if (!receivedText) throw new Error('empty_stream');
              completed = true;
              setHistoryRevision(version => version + 1);
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantMsgId ? { ...m, streaming: false } : m,
                ),
              );
              break;
            } else if (event.type === 'error') {
              throw new Error(event.message === 'invalid_attribution' || event.message === 'profile_changed' ? event.message : 'stream_error');
            } else {
              throw new Error('invalid_stream_event');
            }
        }
      }
      if (!completed) throw new Error('incomplete_stream');
      } finally {
        await reader.cancel().catch(() => undefined);
        reader.releaseLock();
      }
    } catch (e) {
      if (abortRef.current !== controller || controller.signal.aborted || (e instanceof Error && e.name === 'AbortError')) return;
      const cause = e instanceof Error ? e.message : '';
      setError(cause === 'profile_changed'
        ? { text: 'Tu perfil cambió mientras conversabas. Actualizá la página para usar la versión actual.' }
        : { text: cause === 'invalid_attribution'
          ? 'La respuesta citaba algo que no está en tu entrevista, así que no la mostramos.'
          : 'No llegó la respuesta. Tu pregunta sigue acá.', retry: { label: 'Intentar de nuevo', message, fresh } });
      setMessages(prev => prev.filter(m => m.id !== assistantMsgId));
    } finally {
      if (abortRef.current === controller) {
        setSending(false);
        abortRef.current = null;
      }
    }
  }

  const isEmpty = messages.length === 0;

  const contextControl = profile?.context && <ChatContext context={profile.context} enabled={useContext} onEnable={setUseContext} busy={sending || loadingConversation} />;
  const active = !crisis && !loadingConversation && isEmpty;
  useImperativeHandle(talk, () => ({ ask: message => void handleSend(message), draft: prepare }));
  const thread = crisis ? <CrisisCard resources={crisis.resources} severity={crisis.severity} extraMessage={crisis.extraMessage}
    onReviewDraft={reviewDraft ? () => setCrisis(null) : undefined} /> : <>
    <div className="chat-messages" role="region" aria-label="Mensajes de la conversación" aria-live="polite" tabIndex={0} hidden={daily && active}>
      {active && !daily && <ChatWelcome />}
      {loadingConversation && <p role="status">Cargando conversación…</p>}
      <ChatThread messages={messages} context={profile?.context} hideDefaultGreeting
        onRepeat={profile?.context && !sending ? (question, withHistory) => {
          setUseContext(withHistory);
          void handleSend(question, { useContext: withHistory, fresh: true });
        } : undefined} />
    </div>
    {error && <div role="alert" className="chat-error"><p>{error.text}</p>
      {error.retry && <button type="button" disabled={sending} onClick={() => {
        const { message, newChat, fresh } = error.retry!;
        if (newChat) handleNewChat();
        void handleSend(message, { newChat, fresh, again: !newChat });
      }}>{error.retry.label}</button>}
    </div>}
    {!error && quota !== null && quota < LOW_QUOTA && <p role="status" className="chat-quota">
      Te queda poco uso por hoy. Se renueva {quotaResetPhrase()}.</p>}
    <GenerationNotice offerExample>La IA está en pausa. Podés leer tu historial.</GenerationNotice>
    <ChatInput draftScope={scope + composer} onSend={handleSend}
      initialDraft={reviewDraft || (draft.current?.scope === scope ? draft.current.value : '')}
      onDraft={value => { draft.current = value ? { scope, value } : null; }}
      disabled={sending || loadingConversation}
      controls={<>{contextControl ?? (daily && profile && <ProfileContextPill profile={profile} />)}<ModePicker value={autonomyMode} onChange={setAutonomyMode} /></>}
      suggestions={daily ? pick => useContext && !active && !messages.some(m => activity && m.content.includes(activity)) && <DailySuggestion activity={activity} finished={finished} pick={pick} />
        : active && profile && useContext ? pick => <QuickPromptChips profile={profile} onPick={pick} /> : undefined} />
    {daily && <CrisisBanner />}
  </>;
  if (daily) return <DailyRoom empty={active} onNew={handleNewChat}>{thread}</DailyRoom>;
  const latest = messages.at(-1);
  return <ConversationRoom empty={active} onNew={handleNewChat} actions={profile?.context && <StepDetails step="chat" small />}
    memory={profile?.context && <HistoryPanel context={profile.context} enabled={useContext} onEnable={setUseContext}
      cited={latest?.role === 'assistant' && !latest.streaming ? splitReply(latest.content).ids : []} />}
    history={close => <ConversationsSidebar activeConversationId={conversationId} revision={historyRevision}
      onSelect={id => { close(); void handleSelectConversation(id); }}
      onNewChat={() => { close(); handleNewChat(); }} />}>{thread}</ConversationRoom>;
}
