'use client';

import Link from 'next/link';
import type { CrisisResource } from '@/lib/chat/crisis-resources';
import { SupportLines } from './SupportLines';
import styles from './Support.module.css';

interface CrisisCardProps {
  resources: CrisisResource[];
  local?: boolean;
  severity: string;
  extraMessage?: string;
  onReviewDraft?: () => void;
}

/** The conversation stops and the people who can help take its place. */
export function CrisisCard({ resources, severity, extraMessage, onReviewDraft, local }: CrisisCardProps) {
  const unavailable = severity === 'classifier_error';
  return <div role="alert" data-pause="" className={styles.pause}>
    <h2 className="voice">{unavailable ? <>No pudimos revisar <b>tu mensaje</b></> : <>Hagamos <b>una pausa</b></>}</h2>
    <p>{unavailable ? 'El servicio falló. La conversación quedó en pausa y no se generó una respuesta. Podés recuperar el borrador en esta pantalla.'
      : 'La revisión automática encontró algo que podría requerir atención. Puede equivocarse. Si necesitás ayuda ahora, buscá apoyo de una persona o un servicio de asistencia.'}
      {!unavailable && extraMessage && <> {extraMessage}</>}</p>
    {resources.length > 0 && <><h3>Recursos de apoyo en Argentina</h3><SupportLines resources={resources} /></>}
    <div className="acts">
      {unavailable && onReviewDraft && <button type="button" className="act" onClick={onReviewDraft}>Volver a mi borrador</button>}
      {!local && <Link href="/" className="quiet-act">Volver al inicio</Link>}
    </div>
  </div>;
}
