'use client';

import { useId, useRef } from 'react';
import { BookOpen, CaretDown, X } from '@phosphor-icons/react';
import type { PersonalContext } from '@/types';
import { OwnerReflection } from './OwnerReflection';
import { SourceList } from './SourceList';
import styles from './Context.module.css';

export function ChatContext({ context, enabled, onEnable, busy }: {
  context: PersonalContext; enabled: boolean; onEnable: (value: boolean) => void; busy: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const hasProfile = context.sources.length > 0;
  return <>
    <button type="button" className={styles.open} aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
      <BookOpen size={18} aria-hidden="true" />
      {enabled ? 'Qué usa el chat' : 'Solo mi mensaje'}
    </button>
    <dialog ref={dialog} aria-labelledby={title} className={styles.dialog}>
      <header className={styles.bar}>
        <h2 id={title}>Qué usa el chat</h2>
        <button type="button" aria-label="Cerrar contexto" onClick={() => dialog.current?.close()}><X size={18} /></button>
      </header>
      <label className={styles.switch}>
        <input type="checkbox" checked={enabled} disabled={busy} onChange={event => onEnable(event.target.checked)} />
        Usar mi perfil y la conversación
      </label>
      <p className={styles.hint}>{enabled
        ? 'Al responder, la IA puede recibir el perfil disponible y hasta diez mensajes recientes de este chat desde la última actualización del perfil. Siempre podés corregir una idea.'
        : 'Mientras esté apagado, la IA recibe solo tu mensaje. El historial se guarda. Al reactivar el contexto o volver a abrir esta pantalla, el chat podrá consultar los mensajes recientes.'}</p>
      {enabled && <>
        {context.interview === 'unavailable' && <p>La entrevista ya no está disponible para personalizar.</p>}
        <OwnerReflection context={context} inChat />
        {hasProfile && <details className={styles.detail}>
          <summary>Ver los registros disponibles <CaretDown size={16} aria-hidden="true" /></summary>
          <p>Los textos largos se muestran en fragmentos. Los puntos entre corchetes indican dónde hay un recorte.</p>
          <SourceList sources={context.sources} />
        </details>}
        <details className={styles.detail}>
          <summary>Cómo se usan los rasgos <CaretDown size={16} aria-hidden="true" /></summary>
          <p>Si completaste el cuestionario, el chat puede consultar cómo te describiste en cinco aspectos. Por ejemplo, puede preguntarte si disfrutás más una tarea en grupo o a solas. La respuesta la das vos.</p>
          <p>El modelo experimental procesa solo tus respuestas libres. Las estimaciones con poca evidencia quedan fuera de la conversación. Las imágenes de Jung son metáforas para pensar.</p>
        </details>
      </>}
    </dialog>
  </>;
}
