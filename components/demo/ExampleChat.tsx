'use client';

import { useImperativeHandle, useState, type Ref } from 'react';
import { ArrowCounterClockwise, Books, Footprints, Lightbulb, PencilSimple } from '@phosphor-icons/react';
import { ChatContext } from '@/components/context/ChatContext';
import { HistoryPanel } from '@/components/context/HistoryPanel';
import { ChatThread } from '@/components/chat/ChatThread';
import { ChatInput } from '@/components/chat/ChatInput';
import { CrisisBanner } from '@/components/chat/CrisisBanner';
import { CrisisCard } from '@/components/chat/CrisisCard';
import { DailyRoom, DailySuggestion } from '@/components/today/DailyChat';
import { ConversationIndex } from '@/components/chat/ConversationsSidebar';
import { ConversationRoom, ChatWelcome, ModePicker } from '@/components/chat/ConversationRoom';
import { useViewPreference } from '@/components/layout/WorkspaceViews';
import { ExampleScaleEvidence } from './ExampleScaleEvidence';
import { needsPause } from '@/lib/demo/local-intent';
import { answerSample, type LocalFocus } from '@/lib/demo/local-dialogue';
import { basisMark, splitReply } from '@/lib/chat/attribution';
import { crisisResources } from '@/lib/chat/crisis-resources';
import type { DailyTalk, PersonalContext, ReflectionReview } from '@/types';
import styles from './Example.module.css';

type Turns = Array<{ id: string; role: 'user' | 'assistant'; content: string }>;
interface Thread { key: number; messages: Turns; focus?: LocalFocus }
export interface ExampleConversation extends Thread {
  enabled: boolean;
  previous: Thread[];
  paused?: boolean;
  draft?: string;
}

export function ExampleChat({ context, conversation, onChange, onHistory, onReview, daily, talk, activity, finished }: {
  context: PersonalContext;
  conversation: ExampleConversation;
  onChange: (next: ExampleConversation) => void;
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
  const prompts = !enabled ? [] : context.interview === 'available' ? [
    { label:'Una decisión pendiente', text:'¿Cómo suelo decidir entre dos opciones?', Icon:Lightbulb },
    { label:'Empezar el boceto', text:'Me cuesta empezar el boceto, ¿cómo lo pruebo?', Icon:Footprints },
    { label:'Volver a lo que escribí', text:'¿Y lo que escribí?', Icon:PencilSimple },
  ] : [{ label:'Mi cuestionario', text:'¿Qué aporta el cuestionario?', Icon:Books }];
  const threads = [...(messages.length ? [{ key, messages, focus }] : []), ...previous];

  function ask(text: string, withContext = enabled) {
    if (conversation.paused || !text.trim()) return;
    if (needsPause(text)) {
      onChange({ ...conversation, paused:true, draft:'', focus:undefined });
      return;
    }
    const answer = answerSample(text, context, withContext, mode, withContext === enabled ? focus : undefined);
    const cited = splitReply(answer.content).ids.length > 0;
    const content = cited ? answer.content : answer.content + basisMark(withContext ? 'uncited' : 'isolated');
    onChange({ ...conversation, enabled:withContext, draft:'', focus:answer.focus, messages: [...messages,
      { id: key + '-q-' + messages.length, role:'user', content:text },
      { id: key + '-a-' + messages.length, role:'assistant', content },
    ] });
  }
  function prepare(draft: string) {
    onChange({ ...conversation, draft });
    resetComposer(value => value + 1);
    requestAnimationFrame(() => document.getElementById('chat-input')?.focus({ preventScroll: true }));
  }
  function openThread(thread?: Thread) {
    if (thread) onChange({ ...thread, enabled, previous:threads.filter(t => t.key !== thread.key) });
    else onChange({ enabled, messages:[], key:Math.max(key,...threads.map(t => t.key)) + 1, previous:threads });
  }
  function reset() { onChange({ enabled, messages:[], previous, key:key + 1 + Math.max(0,...previous.map(t => t.key)) }); }

  const control = <ChatContext context={context} enabled={enabled} onEnable={onHistory} onExampleReview={onReview} busy={false} />;
  const empty = !messages.length && !conversation.paused;
  const entries = threads.map(thread => ({
    id:String(thread.key), title:thread.messages[0].content.slice(0,100),
    preview:thread.messages.filter(m => m.role === 'user').map(m => m.content).join(' '),
    createdAt:'', lastMessageAt:'', messageCount:thread.messages.length,
  }));
  useImperativeHandle(talk, () => ({ ask: text => ask(text), draft: prepare }));
  const thread = conversation.paused ? <CrisisCard resources={crisisResources()} severity="high" local /> : <>
    <div className="chat-messages" role="region" aria-label="Mensajes de la conversación" aria-live="polite" tabIndex={0} hidden={daily && empty}>
      {empty && !daily && <ChatWelcome />}
      <ChatThread key={key} messages={messages} context={context} reportDetail={<ExampleScaleEvidence />} hideDefaultGreeting
        onRepeat={ask} />
    </div>
    <ChatInput draftScope={[key, context.updatedAt, composer].join('-')} onSend={text => ask(text)} initialDraft={conversation.draft}
      onDraft={draft => onChange({ ...conversation, draft })}
      controls={<>{control}<ModePicker value={mode} onChange={setMode} /></>}
      suggestions={pick => daily
        ? enabled && !empty && !messages.some(m => activity && m.content.includes(activity)) && <DailySuggestion activity={activity} finished={finished} pick={pick} />
        : empty && prompts.length > 0 && <div className="chat-shortcuts" role="group" aria-label="Preguntas del ejemplo">
          {prompts.map(item => {
            const Icon = item.Icon;
            return <button type="button" key={item.label} onClick={() => pick(item.text)}><Icon size={18} aria-hidden="true" />{item.label}</button>;
          })}
        </div>} />
    {daily && <><p className={styles.local}>Ejemplo sin IA en vivo. Responde con reglas sobre el caso de Ana.</p><CrisisBanner /></>}
  </>;
  if (daily) return <DailyRoom empty={empty} onNew={() => openThread()}>{thread}</DailyRoom>;
  const latest = messages.at(-1);
  return <ConversationRoom empty={empty} example onNew={() => openThread()}
    memory={<HistoryPanel example context={context} enabled={enabled} onEnable={onHistory}
      cited={latest?.role === 'assistant' ? splitReply(latest.content).ids : []} />}
    actions={!empty && <button type="button" title="Reiniciar chat" aria-label="Reiniciar chat" onClick={reset}>
      <ArrowCounterClockwise size={22} aria-hidden="true" />
    </button>}
    history={close => <ConversationIndex entries={entries} activeConversationId={String(key)} example
      onNewChat={() => { close(); openThread(); }}
      onSelect={id => { close(); openThread(threads.find(thread => String(thread.key) === id)); }} />}>{thread}</ConversationRoom>;
}
