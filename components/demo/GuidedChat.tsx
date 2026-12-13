'use client';

import { ArrowCounterClockwise, ArrowUpRight } from '@phosphor-icons/react';
import { ChatContext } from '@/components/context/ChatContext';
import { ChatThread } from '@/components/chat/ChatThread';
import { CrisisBanner } from '@/components/chat/CrisisBanner';
import { ContextualGreeting } from '@/components/chat/ContextualGreeting';
import { InteriorPrint } from '@/components/portrait/InteriorPrint';
import { DEMO_ARCHETYPE } from '@/lib/demo/seed';
import { interiorPrompts, sampleReply, type SamplePrompt } from '@/lib/demo/interior';
import type { PersonalContext, ReflectionReview } from '@/types';
import styles from './Example.module.css';

export interface ExampleConversation {
  enabled: boolean;
  messages: Array<{ id: string; role: 'user' | 'assistant'; content: string }>;
}

// This page has no composer or network path. Use the actual source dialog,
// user/assistant bubbles and attribution renderer with scripted turns.
export function GuidedChat({ context, conversation, onChange, onReview }: {
  context: PersonalContext;
  conversation: ExampleConversation;
  onChange: (next: ExampleConversation) => void;
  onReview: (value: ReflectionReview) => void;
}) {
  const { messages, enabled } = conversation;
  const prompts = interiorPrompts.filter(item => !enabled ? item.id === 'try'
    : context.interview === 'available' || item.id === 'report' || item.id === 'try');
  function ask(id: SamplePrompt, text: string) {
    const answer = sampleReply(context, id, enabled);
    onChange({ enabled, messages: [...messages,
      { id: 'q-' + messages.length, role: 'user', content: text },
      { id: 'a-' + messages.length, role: 'assistant', content: answer },
    ] });
  }

  return <div className={`chat-experience ${styles.chat}`}>
    <div className="chat-heading"><h1>Chat</h1><CrisisBanner /></div>
    <div className={`chat-layout ${styles.columns}`}>
      <aside className={styles.guide} aria-label="Cómo probar el chat">
        <InteriorPrint subject="swallows" phase={messages.length / 2} className={styles.birds} />
        <div><h2>Una charla guiada</h2><p>Elegí una pregunta y abrí las fuentes de la respuesta. Después probá apagar el perfil.</p></div>
      </aside>
      <div className="chat-reading-surface">
        <div className={styles.tools}>
          <ChatContext context={context} enabled={enabled} onEnable={next => onChange({ messages, enabled: next })}
            onExampleReview={onReview} busy={false} />
          <button type="button" onClick={() => onChange({ messages: [], enabled })} disabled={!messages.length}>
            <ArrowCounterClockwise size={17} aria-hidden="true" /> Reiniciar chat
          </button>
        </div>
        <div className="chat-messages flex flex-col" role="region" aria-label="Mensajes de la conversación" aria-live="polite" tabIndex={0}>
          {messages.length === 0 && enabled && <ContextualGreeting profile={{ firstName: 'Ana', archetype: DEMO_ARCHETYPE, context }} />}
          {messages.length === 0 && !enabled && <div className="chat-welcome">
            <h2>¿Por dónde querés empezar?</h2><p>El perfil está apagado. La respuesta solo toma en cuenta la pregunta.</p>
          </div>}
          <ChatThread messages={messages} context={enabled ? context : undefined} hideDefaultGreeting />
        </div>
        <div className={styles.prompts} role="group" aria-label="Preguntas del ejemplo">
          <p>Respuestas preparadas para este ejemplo. No se consulta a una IA.</p>
          <div>{prompts.map(item => <button type="button" key={item.id} onClick={() => ask(item.id, item.text)}>
            {item.text} <ArrowUpRight size={16} aria-hidden="true" />
          </button>)}</div>
        </div>
      </div>
    </div>
  </div>;
}
