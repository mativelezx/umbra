'use client';

import { useId, useRef } from 'react';
import { Lifebuoy, X } from '@phosphor-icons/react';
import { SupportLines } from '@/components/chat/SupportLines';
import { t } from '@/lib/i18n/dict';

/** Always one touch away while somebody is writing about their life. */
export function SupportHelp() {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  return <>
    <button type="button" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}><Lifebuoy size={18} aria-hidden="true" /> Recursos de apoyo</button>
    <dialog ref={dialog} className="window" aria-labelledby={title}>
      <header><h2 id={title}>{t('onboarding.disclaimer_title')}</h2>
        <button type="button" aria-label="Cerrar" onClick={() => dialog.current?.close()}><X size={20} /></button></header>
      <p style={{ marginBottom: 20 }}>{t('onboarding.disclaimer_text')}</p>
      <SupportLines />
    </dialog>
  </>;
}
