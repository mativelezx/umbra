'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { LonePage } from '@/components/layout/LonePage';
import { Button } from '@/components/ui/Button';
import { buttonClass } from '@/components/ui/button-class';
import { reloadIfPieceIsMissing } from '@/lib/recover';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[app/error]', {
      message: error.message,
      digest: error.digest,
      stack: error.stack,
    });
    reloadIfPieceIsMissing(error);
  }, [error]);

  return <LonePage figure="wondering" history={false}>
    <h1>No pudimos abrir <b>esta página.</b></h1>
    <p>No es algo que hayas hecho vos. Probá de nuevo o volvé al inicio.</p>
    <div className="acts">
      <Button onClick={reset}>Volver a intentar</Button>
      <Link href="/" className={buttonClass({ variant: 'secondary' })}>Volver al inicio</Link>
    </div>
    {error.digest && <p>Código de referencia: {error.digest}</p>}
  </LonePage>;
}
