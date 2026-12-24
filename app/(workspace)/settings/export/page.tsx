'use client';

import { useState } from 'react';
import { DownloadSimple } from '@phosphor-icons/react';
import { AccountPage } from '@/components/account/AccountOptions';
import { Button } from '@/components/ui/Button';
import { Notice } from '@/components/ui/Notice';
import { WorkspaceLink } from '@/components/layout/WorkspaceLink';

export default function SettingsExportPage() {
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDownload() {
    setDownloading(true);
    setError(null);
    try {
      const res = await fetch('/api/account/export', { method: 'GET' });
      if (!res.ok) throw new Error('export_failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `umbra-datos-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError('No pudimos preparar tu archivo. Probá de nuevo.');
    } finally {
      setDownloading(false);
    }
  }

  return <AccountPage route="/settings/export">
    <p>Tus respuestas, tu lectura, tus actividades, tus conversaciones, tu carta al futuro y los permisos que diste. Todo en un archivo.</p>
    <div className="acts">
      {error && <Notice error>{error}</Notice>}
      <Button onClick={handleDownload} loading={downloading}><DownloadSimple size={21} aria-hidden="true" /> Descargar mis datos</Button>
    </div>
    <p>Viene en formato JSON y se abre con cualquier editor de texto. Es tu derecho de acceso según la Ley 25.326. Para leerlo cómodo, usá <WorkspaceLink href="/export">tu informe en PDF</WorkspaceLink>.</p>
  </AccountPage>;
}
