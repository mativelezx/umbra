'use client';

import { useId, useRef, useState } from 'react';
import { ArrowCounterClockwise, ArrowRight, X } from '@phosphor-icons/react';
import { Button } from '@/components/ui/Button';
import { Notice } from '@/components/ui/Notice';
import { forgetBrowserData } from '@/lib/account/browser-data';
import styles from './Account.module.css';

/** Only the demonstration account gets this row; the server decides again when
 * it is used. */
export function RestartAccount() {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function restart() {
    setBusy(true);
    setFailed(false);
    try {
      const res = await fetch('/api/account/restart', { method: 'POST' });
      if (!res.ok) throw new Error('restart_failed');
      await forgetBrowserData();
      // The page kept by the Back button still shows the old account.
      window.addEventListener('pageshow', event => { if (event.persisted) window.location.reload(); });
      // A full load, so nothing of the old account stays in memory either.
      window.location.replace('/consent');
    } catch {
      setFailed(true);
      setBusy(false);
    }
  }

  return <>
    <button type="button" className={styles.restart} aria-haspopup="dialog" onClick={() => { setFailed(false); dialog.current?.showModal(); }}>
      <span aria-hidden="true"><ArrowCounterClockwise size={23} /></span>
      <span><strong>Empezar de nuevo</strong>Dejar esta cuenta como recién creada y volver a hacer todo el recorrido.</span>
      <ArrowRight size={21} aria-hidden="true" />
    </button>
    <dialog ref={dialog} className="window" aria-labelledby={title} onCancel={event => { if (busy) event.preventDefault(); }}>
      <header><h2 id={title}>¿Empezar de nuevo?</h2>
        <button type="button" aria-label="Cerrar" disabled={busy} onClick={() => dialog.current?.close()}><X size={20} /></button></header>
      <div className={styles.sure}>
        <p>Se borran tu entrevista, tu cuestionario, tu lectura, tus charlas y tus actividades. Tu cuenta y tu contraseña quedan.</p>
        <p>También se borran tu carta al futuro, tu consentimiento y lo que hayas aportado a la investigación. No se puede deshacer.</p>
      </div>
      {failed && <Notice error>No pudimos terminar de borrar. Probá de nuevo: sigue desde donde quedó.</Notice>}
      <div className="acts">
        <Button loading={busy} onClick={restart}>{busy ? 'Borrando…' : 'Borrar y empezar de nuevo'}</Button>
        <Button variant="ghost" disabled={busy} onClick={() => dialog.current?.close()}>Cancelar</Button>
      </div>
    </dialog>
  </>;
}
