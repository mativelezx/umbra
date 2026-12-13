import { useExamplePath } from '@/components/layout/WorkspaceLink';
import { Companion } from '@/components/ui/Companion';
import type { MessageRole, PersonalContext } from '@/types';
import { CaretDown } from '@phosphor-icons/react';
import { splitReply } from '@/lib/chat/attribution';
import { SourceList } from '@/components/context/SourceList';
import styles from '@/components/context/Context.module.css';
import { cn } from '@/lib/utils';
import { ExplainedText } from '@/components/ui/ExplainedText';

interface MessageBubbleProps {
  role: MessageRole;
  content: string;
  streaming?: boolean;
  context?: PersonalContext;
}

export function MessageBubble({ role, content, streaming = false, context }: MessageBubbleProps) {
  const example = useExamplePath();
  const isUser = role === 'user';
  const parsed = isUser ? null : splitReply(content);
  const sources = parsed && context && parsed.version === Date.parse(context.updatedAt)
    ? context.sources.filter(source => parsed.ids.includes(source.id)) : [];
  return (
    <div className={cn('flex gap-2 items-end', isUser ? 'message-author justify-end' : 'message-reply justify-start')}>
      <div
        className={cn(
          'max-w-[85%] rounded-2xl px-5 py-3.5',
          isUser
            ? 'bg-text-1 text-white rounded-br-sm'
            : 'bg-umbra-fog text-text-1 rounded-bl-sm',
        )}
      >
        <p className="whitespace-pre-wrap font-body text-sm leading-relaxed md:text-base">
          {isUser ? content : <ExplainedText text={parsed?.text ?? content} />}
          {streaming && (
            <span className="ml-1 inline-block h-4 w-0.5 animate-pulse bg-violet-400 align-middle" />
          )}
        </p>
        {parsed && parsed.ids.length > 0 && <details className={`${styles.detail} ${styles.citation}`}
          onToggle={event => {
            const panel = event.currentTarget;
            if (!panel.open) return;
            const thread = panel.closest('.chat-messages');
            if (!thread) return;
            const box = panel.getBoundingClientRect();
            const frame = thread.getBoundingClientRect();
            const delta = Math.min(box.top - frame.top, box.bottom - frame.bottom + 12);
            if (delta > 0) thread.scrollBy?.({ top: delta, behavior: 'instant' });
          }}>
          <summary>¿En qué se basó? <CaretDown size={15} aria-hidden="true" /></summary>
          {sources.length === parsed.ids.length ? <>
            <SourceList sources={sources} />
            <span className={styles.notice}>{example ? 'Son las fuentes del ejemplo guiado. Podés cuestionar la relación.' : 'La IA señaló estas respuestas. Podés cuestionar la relación que propuso.'}</span>
          </> : <span className={styles.notice}>La versión del perfil usada en esta respuesta no está disponible en el contexto actual.</span>}
        </details>}
      </div>
      {isUser && <Companion />}
    </div>
  );
}
