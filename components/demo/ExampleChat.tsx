'use client';

import { ArrowCounterClockwise, Books, Footprints, Lightbulb, PencilSimple } from '@phosphor-icons/react';
import { ChatContext } from '@/components/context/ChatContext';
import { ChatThread } from '@/components/chat/ChatThread';
import { ChatInput } from '@/components/chat/ChatInput';
import { CrisisBanner } from '@/components/chat/CrisisBanner';
import { CrisisCard } from '@/components/chat/CrisisCard';
import { AutonomyDial, type AutonomyMode } from '@/components/chat/AutonomyDial';
import { DailyGreeting, DailySuggestion } from '@/components/today/DailyChat';
import { ConversationIndex } from '@/components/chat/ConversationsSidebar';
import { ConversationRoom, ChatWelcome, ModePicker } from '@/components/chat/ConversationRoom';
import { useViewPreference } from '@/components/layout/WorkspaceViews';
import { ExampleScaleEvidence } from './ExampleScaleEvidence';
import { needsPause } from '@/lib/demo/local-intent';
import { answerSample, type LocalFocus } from '@/lib/demo/local-dialogue';
import { crisisResources } from '@/lib/chat/crisis-resources';
import type { PersonalContext, ReflectionReview } from '@/types';
import styles from './Example.module.css';

type Turns = Array<{ id: string; role: 'user' | 'assistant'; content: string }>;
interface Thread { key: number; messages: Turns; focus?: LocalFocus }
export interface ExampleConversation extends Thread {
  enabled: boolean;
  previous: Thread[];
  paused?: boolean;
  draft?: string;
}

const helpers: Record<AutonomyMode,string> = {
  mirror:'Recupera lo que dijo Ana.',
  guide:'Conecta dos ideas con una pregunta.',
  challenge:'Propone otra explicación.',
};

export function ExampleChat({ context, conversation, onChange, onReview, daily, activity, finished }: {
  context: PersonalContext;
  conversation: ExampleConversation;
  onChange: (next: ExampleConversation) => void;
  onReview: (value: ReflectionReview) => void;
  daily: boolean;
  activity?: string;
  finished?: boolean;
}) {
  const { messages, enabled, previous, key, focus } = conversation;
  const [mode, setMode] = useViewPreference('chatMode', 'guide');
  const prompts = !enabled ? [] : context.interview === 'available' ? [
    { label:'Una decisión pendiente', text:'¿Cómo suelo decidir entre dos opciones?', Icon:Lightbulb },
    { label:'Empezar el boceto', text:'Me cuesta empezar el boceto, ¿cómo lo pruebo?', Icon:Footprints },
    { label:'Volver a lo que escribí', text:'¿Y lo que escribí?', Icon:PencilSimple },
  ] : [{ label:'Mi cuestionario', text:'¿Qué aporta el cuestionario?', Icon:Books }];
  const threads = [...(messages.length ? [{ key, messages, focus }] : []), ...previous];

  function ask(text: string) {
    if (conversation.paused || !text.trim()) return;
    if (needsPause(text)) {
      onChange({ ...conversation, paused:true, draft:'', focus:undefined });
      return;
    }
    const answer = answerSample(text, context, enabled, mode, focus);
    onChange({ ...conversation, draft:'', focus:answer.focus, messages: [...messages,
      { id: key + '-q-' + messages.length, role:'user', content:text },
      { id: key + '-a-' + messages.length, role:'assistant', content:answer.content },
    ] });
  }
  function openThread(thread?: Thread) {
    if (thread) onChange({ ...thread, enabled, previous:threads.filter(t => t.key !== thread.key) });
    else onChange({ enabled, messages:[], key:Math.max(key,...threads.map(t => t.key)) + 1, previous:threads });
  }
  function reset() { onChange({ enabled, messages:[], previous, key:key + 1 + Math.max(0,...previous.map(t => t.key)) }); }

  const control = <ChatContext context={context} enabled={enabled} onEnable={next => onChange({ ...conversation, enabled:next,
    focus:undefined, draft:'', previous:previous.map(thread => ({ ...thread, focus:undefined })) })}
    onExampleReview={onReview} busy={false} />;
  const empty = !messages.length && !conversation.paused;
  const entries = threads.map(thread => ({
    id:String(thread.key), title:thread.messages[0].content.slice(0,100),
    preview:thread.messages.filter(m => m.role === 'user').map(m => m.content).join(' '),
    createdAt:'', lastMessageAt:'', messageCount:thread.messages.length,
  }));
  return <ConversationRoom daily={daily} empty={empty} example onNew={() => openThread()}
    actions={!empty && <button type="button" title="Reiniciar chat" aria-label="Reiniciar chat" onClick={reset}>
      <ArrowCounterClockwise size={20} aria-hidden="true" />
    </button>}
    history={close => <ConversationIndex entries={entries} activeConversationId={String(key)} example
      onNewChat={() => { close(); openThread(); }}
      onSelect={id => { close(); openThread(threads.find(thread => String(thread.key) === id)); }} />}>
    {conversation.paused ? <>
      <CrisisCard resources={crisisResources()} severity="high" local />
      {daily && <button type="button" className={styles.reset} onClick={reset}>Reiniciar chat</button>}
    </> : <>
      {daily && <div className="chat-context">
        {control}
        <div className="chat-modes"><AutonomyDial value={mode} onChange={setMode} />
          <p aria-live="polite">{enabled ? helpers[mode] : 'Solo se usa el mensaje que escribís.'}</p>
        </div>
      </div>}
      <div className="chat-messages" role="region" aria-label="Mensajes de la conversación" aria-live="polite" tabIndex={0}>
        {empty && (daily ? <DailyGreeting /> : <ChatWelcome />)}
        <ChatThread key={key} messages={messages} context={enabled ? context : undefined} reportDetail={<ExampleScaleEvidence />} hideDefaultGreeting />
      </div>
      {daily && <><CrisisBanner /><div className={styles.local}>Ejemplo sin IA en vivo · Responde con reglas sobre el caso de Ana.</div></>}
      <ChatInput draftScope={key + '-' + enabled + '-' + context.updatedAt} onSend={ask} initialDraft={conversation.draft}
        onDraft={draft => onChange({ ...conversation, draft })}
        controls={!daily && <>{control}<ModePicker value={mode} onChange={setMode} example /></>}
        placeholder="Escribí tu mensaje…" suggestions={pick => daily
          ? enabled && <DailySuggestion activity={activity} finished={finished} pick={pick} />
          : empty && prompts.length > 0 && <div className="chat-shortcuts" role="group" aria-label="Preguntas del ejemplo">
            {prompts.map(item => {
              const Icon = item.Icon;
              return <button type="button" key={item.label} onClick={() => pick(item.text)}><Icon size={16} aria-hidden="true" />{item.label}</button>;
            })}
          </div>} />
    </>}
  </ConversationRoom>;
}
