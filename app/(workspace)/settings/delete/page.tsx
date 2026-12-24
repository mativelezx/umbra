'use client';

import { useState } from 'react';
import { AccountPage } from '@/components/account/AccountOptions';
import { Button } from '@/components/ui/Button';
import { Notice } from '@/components/ui/Notice';
import { Tick } from '@/components/ui/Tick';
import styles from '@/components/account/Account.module.css';

export default function SettingsDeletePage() {
  const [confirm, setConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [devLink, setDevLink] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleRequest() {
    setLoading(true);
    setError(null);
    setDevLink(null);
    try {
      const res = await fetch('/api/account/delete/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        if (data.error === 'email_not_configured') { setError('El email de confirmación no está disponible. La cuenta sigue activa.'); return; }
        throw new Error(data.error ?? 'delete_request_failed');
      }
      if (data.data?.emailSent) {
        setMessage(
          'Te enviamos un email con un enlace de confirmación. Vence en 5 minutos.',
        );
      } else if (data.data?.devMagicLink) {
        setMessage(
          'Modo desarrollo: no hay email configurado. Usá este enlace para confirmar (vence en 5 min):',
        );
        setDevLink(data.data.devMagicLink);
      } else {
        // Unreachable in production — any prod path must resolve to an error.
        setError('No pudimos procesar el pedido. Probá de nuevo.');
      }
    } catch (e) {
      setError('No pudimos procesar el pedido. Probá de nuevo.');
    } finally {
      setLoading(false);
    }
  }

  return <AccountPage route="/settings/delete">
    <p>Se borra tu cuenta y todo lo que guardaste en Umbra. <strong>No se puede deshacer</strong> y no alcanza a las copias que hayas descargado.</p>
    <p>Te mandamos un enlace que vence en cinco minutos. Abrilo con tu sesión iniciada. Al final elegís si retirás también tu aporte a la investigación. El proceso tiene varios pasos: si alguno falla, te avisamos.</p>
    <div className={styles.stack}>
      <Tick checked={confirm} onChange={(e) => setConfirm(e.target.checked)}>Entiendo que es irreversible y quiero seguir adelante.</Tick>
      {error && <Notice error>{error}</Notice>}
      {message && <Notice>{message}{devLink && <> <a href={devLink}>{devLink}</a></>}</Notice>}
      <Button disabled={!confirm || loading || !!message} loading={loading} onClick={handleRequest}>Mandame el enlace de confirmación</Button>
    </div>
  </AccountPage>;
}
