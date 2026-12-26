'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { ArrowsClockwise, CaretDown, ChatText, Check, Copy, User } from '@phosphor-icons/react';
import { BrandMark } from '@/components/layout/BrandMark';
import { useExamplePath } from '@/components/layout/WorkspaceLink';
import { DetailRail } from '@/components/layout/DetailRail';
import { Companion } from '@/components/ui/Companion';
import type { MessageRole, PersonalContext } from '@/types';
import { splitReply } from '@/lib/chat/attribution';
import { citeableSources } from '@/lib/profile/context';
import { BFI2S_SOURCE } from '@/lib/assessment/bfi2s';
import { SourceList } from '@/components/context/SourceList';
import { SourceName } from '@/components/context/SourceName';
import styles from '@/components/context/Context.module.css';
import { cn } from '@/lib/utils';
import { ExplainedText } from '@/components/ui/ExplainedText';
import { ReplyProgress, type ReplyStep } from './ReplyProgress';

interface MessageBubbleProps {
  role: MessageRole;
  content: string;
  streaming?: boolean;
  context?: PersonalContext;
  expanded?: boolean;
  reportDetail?: ReactNode;
  onExpand?: (value: boolean) => void;
  step?: ReplyStep;
  usesHistory?: boolean;
  /** Inside a comparison the column heading already names the setting. */
  compared?: boolean;
  onRepeat?: () => void;
  repeatWithHistory?: boolean;
}

function CopyReply({ text }: { text: string }) {
  const [status, setStatus] = useState('');
  useEffect(() => {
    if (!status) return;
    const timer = setTimeout(() => setStatus(''),2200);
    return () => clearTimeout(timer);
  },[status]);
  return <button type="button" className="chat-copy" aria-label="Copiar respuesta" title="Copiar respuesta"
    data-status={status || undefined} onClick={async () => {
      try { await navigator.clipboard.writeText(text); setStatus('Copiado'); }
      catch { setStatus('Seleccioná el texto para copiarlo'); }
    }}>{status === 'Copiado' ? <Check size={16} /> : <Copy size={16} />}<span role="status">{status}</span></button>;
}

export function MessageBubble({ role, content, streaming = false, context, expanded, onExpand, reportDetail, step = 'reviewing', usesHistory = false, compared, onRepeat, repeatWithHistory }: MessageBubbleProps) {
  const example = useExamplePath();
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const isUser = role === 'user';
  // A reference supplied in a user message must stay plain text.
  const parsed = isUser ? null : splitReply(content);
  // The prompt asks for plain prose, but a model may still mark a word with asterisks.
  const prose = (parsed?.text ?? content).replace(/(\*{1,3})([^*\s](?:[^*\n]*[^*\s])?)\1/g, '$2');
  // It may also draw a line of dashes between ideas; the paragraphs already separate them.
  const paragraphs = isUser ? [content] : prose.trim().split(/\n{2,}/)
    .filter((text, index) => !index || !/^(?:-{3,}|\*{3,}|_{3,})$/.test(text.trim()));
  const sources = parsed && context && parsed.version === Date.parse(context.updatedAt)
    ? citeableSources(context).filter(source => parsed.ids.includes(source.id)) : [];
  const current = parsed && sources.length === parsed.ids.length;
  const hasReport = sources.some(source => source.kind === 'report');
  function toggle() {
    onExpand?.(!expanded);
    if (expanded) return;
    requestAnimationFrame(() => {
      const panel = document.getElementById(id);
      const thread = panel?.closest('.chat-messages');
      if (!panel) return;
      if (!thread) {
        // Opening the desktop rail narrows the message column. Keep the
        // control in view if the last paragraph has wrapped onto more lines.
        const anchor = trigger.current;
        const scroller = anchor?.closest('.chat-messages');
        if (anchor && scroller) {
          const offset = anchor.getBoundingClientRect().bottom - scroller.getBoundingClientRect().bottom + 12;
          if (offset > 0) scroller.scrollBy?.({ top: offset, behavior: 'instant' });
        }
        return;
      }
      const box = panel.getBoundingClientRect();
      const frame = thread.getBoundingClientRect();
      // Bring the sources up without losing the control that opened them.
      const top = trigger.current?.getBoundingClientRect().top ?? box.top;
      const distance = Math.min(top - frame.top - 6, box.bottom - frame.bottom + 12);
      if (distance > 0) thread.scrollBy?.({ top: distance, behavior: 'instant' });
    });
  }
  return <div className={cn('flex gap-2 items-end', isUser ? 'message-author justify-end' : 'message-reply justify-start')}>
    {!isUser && <BrandMark />}
    <div className={cn('max-w-[85%] rounded-2xl px-5 py-3.5', isUser
      ? 'bg-text-1 text-white rounded-br-sm' : 'bg-umbra-fog text-text-1 rounded-bl-sm')}>
      {paragraphs.map((text, index) => <p key={index} className="whitespace-pre-wrap font-body text-sm leading-relaxed md:text-base">
        {isUser ? text : <ExplainedText text={text} />}
        {streaming && !content && <ReplyProgress step={step} citations={usesHistory} />}
        {streaming && content && index === paragraphs.length - 1 && <span aria-hidden="true" className="chat-cursor" />}
      </p>)}
      {!isUser && !streaming && <div className="chat-reply-actions">
        {parsed && parsed.ids.length > 0 &&
        <button ref={trigger} type="button" className={styles.footnote} onClick={toggle}
          aria-expanded={Boolean(expanded)} aria-controls={expanded ? id : undefined}>
          <span>De dónde salió:</span>
          {current && sources.map(source => <span key={source.id}><SourceName source={source} /></span>)}
          <CaretDown size={15} aria-hidden="true" />
        </button>}
        {parsed?.basis === 'uncited' && <span className={styles.origin} title="Tenía tu historia disponible y respondió de forma general.">
          <User size={16} aria-hidden="true" />No citó tu historia</span>}
        {parsed?.basis === 'isolated' && !compared && <span className={styles.origin} title="No recibió tu entrevista ni los mensajes anteriores.">
          <ChatText size={16} aria-hidden="true" />Usó solo tu mensaje</span>}
        {onRepeat && <button type="button" className={styles.repeat} onClick={onRepeat}>
          <ArrowsClockwise size={16} aria-hidden="true" />{repeatWithHistory ? 'Probar con mi historia' : 'Probar sin mi historia'}
        </button>}
        <CopyReply text={prose} />
      </div>}
      {parsed && !streaming && parsed.ids.length > 0 && expanded && (current ?
          <DetailRail id={id} title="Fuentes de esta respuesta" close={() => {
            onExpand?.(false);
            trigger.current?.focus({ preventScroll:true });
          }}>
            <div className={styles.evidence} data-view="sources">
              <SourceList sources={sources} ranges={parsed.ranges} />
              {hasReport && reportDetail}
              {hasReport && <a href={BFI2S_SOURCE} target="_blank" rel="noreferrer">Ver cuestionario y clave originales (PDF)</a>}
              <p>{example ? 'Estas son las respuestas del caso de Ana. Podés proponer otra explicación.' :
                parsed.ranges ? 'La IA eligió dos posibilidades de una lista de Umbra y propuso una prueba. Los pasajes que usó están subrayados. Podés proponer otra explicación.' :
                'La IA citó estas respuestas. La relación que propone es una interpretación que podés cuestionar.'}</p>
            </div>
          </DetailRail> : <p className={styles.outdated} id={id}>La versión del perfil usada en esta respuesta no está disponible en el contexto actual.</p>)}
    </div>
    {isUser && <Companion />}
  </div>;
}
