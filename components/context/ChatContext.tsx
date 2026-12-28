'use client';

import { useId, useRef } from 'react';
import { ChatText, Info, User, X } from '@phosphor-icons/react';
import type { PersonalContext, ReflectionReview } from '@/types';
import { HistoryChoice } from './HistoryChoice';
import { OwnerReflection } from './OwnerReflection';
import { SourceList } from './SourceList';
import styles from './Context.module.css';

/** Both states stay visible next to the message instead of inside a dialog. */
export function ChatContext({ context, enabled, onEnable, busy, onExampleReview }: {
  context: PersonalContext; enabled: boolean; onEnable: (value: boolean) => void; busy: boolean;
  onExampleReview?: (value: ReflectionReview) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const uses = [
    { on: true, name: 'Con mi historia', Icon: User, text: onExampleReview
      ? 'La IA recibe la entrevista ficticia de Ana, los promedios de su cuestionario y hasta diez mensajes recientes de este chat. Cuando cita una respuesta, la podés abrir.'
      : 'La IA recibe tu entrevista, los promedios de tu cuestionario y hasta diez mensajes recientes de este chat. Cuando cita una respuesta tuya, la podés abrir.' },
    { on: false, name: 'Solo mi mensaje', Icon: ChatText, text: onExampleReview
      ? 'La respuesta usa solo lo que escribís ahora. No recibe la entrevista de Ana ni los mensajes anteriores.'
      : 'La IA recibe únicamente lo que escribís ahora. No ve tu entrevista ni los mensajes anteriores. El chat se guarda igual en tu cuenta.' },
  ];
  return <>
    <HistoryChoice enabled={enabled} onChange={onEnable} busy={busy}>
      <button type="button" className={styles.about} aria-haspopup="dialog" aria-label="Qué incluye mi historia" title="Qué incluye mi historia"
        onClick={() => dialog.current?.showModal()}><Info size={19} aria-hidden="true" /></button>
    </HistoryChoice>
    <dialog ref={dialog} aria-labelledby={title} className="window">
      <header>
        <h2 id={title}>Qué incluye {onExampleReview ? 'la historia de Ana' : 'mi historia'}</h2>
        <button type="button" aria-label="Cerrar" onClick={() => dialog.current?.close()}><X size={20} /></button>
      </header>
      <dl className={styles.uses}>{uses.map(({ on, name, Icon, text }) => <div key={name}>
        <dt><Icon size={20} weight="fill" aria-hidden="true" />{name}{on === enabled && <em>Elegido ahora</em>}</dt><dd>{text}</dd>
      </div>)}</dl>
      {context.interview === 'unavailable' && <p>Tu entrevista ya no está disponible para personalizar.</p>}
      <div className={styles.folds}>
        {context.reflection && <details>
          <summary>La idea de tu entrevista</summary>
          <OwnerReflection context={context} inChat onExampleReview={onExampleReview} />
        </details>}
        {context.sources.length > 0 && <details>
          <summary>Ver las respuestas que puede usar</summary>
          <p>Los textos largos se muestran recortados. Los puntos entre corchetes marcan dónde.</p>
          <SourceList sources={context.sources} />
        </details>}
        <details>
          <summary>Qué queda afuera</summary>
          <p>Las cifras del modelo experimental no llegan al chat, porque no superaron el control. Las imágenes de Jung son metáforas para pensar.</p>
          <p>Si completaste el cuestionario, el chat puede mencionar cómo te describiste vos. Siempre podés corregirlo.</p>
        </details>
      </div>
    </dialog>
  </>;
}
