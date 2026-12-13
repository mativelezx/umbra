'use client';

import { ChatWelcome, ConversationRoom, ModePicker } from './ConversationRoom';
import { useViewPreference, useWorkspaceDraft } from '@/components/layout/WorkspaceViews';
import { AutonomyDial, AUTONOMY_OPTIONS } from './AutonomyDial';
import { DailyGreeting, DailySuggestion } from '@/components/today/DailyChat';
import { GenerationNotice } from '@/components/ui/GenerationNotice';

import { useCallback, useEffect, useRef, useState } from 'react';
import { CrisisBanner } from '@/components/chat/CrisisBanner';
import { ChatThread } from '@/components/chat/ChatThread';
import { ChatInput } from '@/components/chat/ChatInput';
import { CrisisCard } from '@/components/chat/CrisisCard';
import { ChatContext } from '@/components/context/ChatContext';
import { ProfileContextPill } from '@/components/chat/ProfileContextPill';
import { QuickPromptChips } from '@/components/chat/QuickPromptChips';
import { ConversationsSidebar } from '@/components/chat/ConversationsSidebar';
import type { CrisisResource } from '@/lib/chat/crisis-resources';
import type { Archetype, BigFive, JungFunctions, PersonalContext, MessageRole } from '@/types';
import type { PerDimensionStatus } from '@/lib/profile/dimension-display';

interface Message {
  id: string;
  role: MessageRole;
  content: string;
  streaming?: boolean;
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
  activity?: string;
  finished?: boolean;
}

export function ChatShell({ profile, daily = false, activity, finished }: ChatShellProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [sending, setSending] = useState(false);
  const [historyRevision, setHistoryRevision] = useState(0);
  const [conversationId, setConversationId] = useViewPreference('activeConversation', null);
  const resume = useRef(conversationId);
  const [reviewDraft, setReviewDraft] = useState('');
  const [crisis, setCrisis] = useState<CrisisState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadingConversation, setLoadingConversation] = useState(false);
  const [autonomyMode, setAutonomyMode] = useViewPreference('chatMode', 'guide');
  const [useContext, setUseContext] = useViewPreference('chatContext', true);
  const draft = useWorkspaceDraft();
  const scope = JSON.stringify([profile?.context?.profileId, profile?.context?.updatedAt, conversationId, useContext]);
  // A stale draft must not reappear if a previous scope is selected later.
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
        setError('No pudimos abrir esta conversación.');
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
      setError('Error de red al cargar la conversación.');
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

  async function handleSend(message: string) {
    if (crisis || abortRef.current) return;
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
      ...prev,
      userMsg,
      { id: assistantMsgId, role: 'assistant', content: '', streaming: true },
    ]);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversationId: conversationId ?? undefined,
          message,
          mode: autonomyMode,
          ...(profile?.context ? { useContext, profileVersion: useContext ? profile.context.updatedAt : undefined } : {}),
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
          setError('Alcanzaste tu cupo diario. Volvé mañana.');
          setMessages((prev) => prev.filter((m) => m.id !== assistantMsgId));
          return;
        }
        if (data.error === 'session_expired') {
          setError('Tu sesión en esta conversación expiró. Empezá una nueva.');
          setConversationId(null);
          setMessages((prev) => prev.filter((m) => m.id !== assistantMsgId));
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
      setError(e instanceof Error && e.message === 'invalid_attribution'
        ? 'La IA no pudo respaldar la respuesta con las fuentes indicadas. Podés reformular la pregunta o probar sin contexto.'
        : e instanceof Error && e.message === 'profile_changed'
          ? 'Tu perfil cambió mientras conversabas. Actualizá la página para usar la versión actual.'
          : 'Se cortó la conexión. Reintentá.');
      setMessages((prev) =>
        prev.filter((m) => m.id !== assistantMsgId),
      );
    } finally {
      if (abortRef.current === controller) {
        setSending(false);
        abortRef.current = null;
      }
    }
  }

  const isEmpty = messages.length === 0;


  const contextControl = profile?.context && <ChatContext context={profile.context} enabled={useContext} onEnable={value => {
    draft.current = null;
    setReviewDraft('');
    setUseContext(value);
  }} busy={sending || loadingConversation} />;
  const active = !crisis && !loadingConversation && isEmpty;
  return <ConversationRoom daily={daily} empty={active} onNew={handleNewChat}
    history={close => <ConversationsSidebar activeConversationId={conversationId} revision={historyRevision}
      onSelect={id => { close(); void handleSelectConversation(id); }}
      onNewChat={() => { close(); handleNewChat(); }} />}>
    {crisis ? <CrisisCard resources={crisis.resources} severity={crisis.severity} extraMessage={crisis.extraMessage}
      onReviewDraft={reviewDraft ? () => setCrisis(null) : undefined} /> : <>
      {daily && profile && <div className="chat-context">
        {contextControl ?? <ProfileContextPill profile={profile} />}
        <div className="chat-modes">
          <AutonomyDial value={autonomyMode} onChange={setAutonomyMode} />
          <p aria-live="polite">{AUTONOMY_OPTIONS.find(option => option.value === autonomyMode)?.helper}</p>
        </div>
      </div>}
      <div className="chat-messages" role="region" aria-label="Mensajes de la conversación" aria-live="polite" tabIndex={0}>
        {active && (daily ? <DailyGreeting /> : <ChatWelcome />)}
        {loadingConversation && <p role="status">Cargando conversación…</p>}
        <ChatThread messages={messages} context={useContext ? profile?.context : undefined} hideDefaultGreeting />
      </div>
      {error && <div role="alert" className="chat-error">{error}</div>}
      {daily && <CrisisBanner />}
      <GenerationNotice offerExample>La IA está en pausa. Podés leer tu historial.</GenerationNotice>
      <ChatInput draftScope={scope + composer} onSend={handleSend}
        initialDraft={reviewDraft || (draft.current?.scope === scope ? draft.current.value : '')}
        onDraft={value => { draft.current = value ? { scope, value } : null; }}
        disabled={sending || loadingConversation}
        controls={!daily && <>{contextControl}<ModePicker value={autonomyMode} onChange={setAutonomyMode} /></>}
        suggestions={daily ? pick => useContext && <DailySuggestion activity={activity} finished={finished} pick={pick} />
          : active && profile && useContext ? pick => <QuickPromptChips profile={profile} onPick={pick} compact /> : undefined} />
    </>}
  </ConversationRoom>;
}
