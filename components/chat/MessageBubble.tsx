'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Books, CaretDown, Check, Copy } from '@phosphor-icons/react';
import { BrandMark } from '@/components/layout/BrandMark';
import { useExamplePath } from '@/components/layout/WorkspaceLink';
import { DetailRail } from '@/components/layout/DetailRail';
import { Companion } from '@/components/ui/Companion';
import type { MessageRole, PersonalContext } from '@/types';
import { splitReply } from '@/lib/chat/attribution';
import { citeableSources } from '@/lib/profile/context';
import { BFI2S_SOURCE } from '@/lib/assessment/bfi2s';
import { SourceList } from '@/components/context/SourceList';
import styles from '@/components/context/Context.module.css';
import { cn } from '@/lib/utils';
import { ExplainedText } from '@/components/ui/ExplainedText';

interface MessageBubbleProps {
  role: MessageRole;
  content: string;
  streaming?: boolean;
  context?: PersonalContext;
  expanded?: boolean;
  reportDetail?: ReactNode;
  onExpand?: (value: boolean) => void;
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

export function MessageBubble({ role, content, streaming = false, context, expanded, onExpand, reportDetail }: MessageBubbleProps) {
  const example = useExamplePath();
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const isUser = role === 'user';
  // A reference supplied in a user message must stay plain text.
  const parsed = isUser ? null : splitReply(content);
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
      const distance = Math.min(box.top - frame.top - 50, box.bottom - frame.bottom + 12);
      if (distance > 0) thread.scrollBy?.({ top: distance, behavior: 'instant' });
    });
  }
  return <div className={cn('flex gap-2 items-end', isUser ? 'message-author justify-end' : 'message-reply justify-start')}>
    {!isUser && <BrandMark />}
    <div className={cn('max-w-[85%] rounded-2xl px-5 py-3.5', isUser
      ? 'bg-text-1 text-white rounded-br-sm' : 'bg-umbra-fog text-text-1 rounded-bl-sm')}>
      <p className="whitespace-pre-wrap font-body text-sm leading-relaxed md:text-base">
        {isUser ? content : <ExplainedText text={parsed?.text ?? content} />}
        {streaming && !content && <span role="status" className="chat-preparing">Preparando una respuesta…</span>}
        {streaming && content && <span aria-hidden="true" className="chat-cursor" />}
      </p>
      {!isUser && !streaming && <div className="chat-reply-actions">
        <CopyReply text={parsed?.text ?? content} />
        {parsed && parsed.ids.length > 0 &&
        <button ref={trigger} type="button" className={styles.footnote} onClick={toggle}
          aria-expanded={Boolean(expanded)} aria-controls={expanded ? id : undefined}>
          <Books size={17} aria-hidden="true" /><span>¿En qué se basó?</span>
          {current && sources.map(source => <span key={source.id}>{source.kind === 'report' ? 'BFI-2-S' : 'Resp. ' + source.id.slice(1)}</span>)}
          <CaretDown size={15} aria-hidden="true" />
        </button>}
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
