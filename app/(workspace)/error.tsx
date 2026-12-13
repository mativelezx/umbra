'use client';

import { ArrowClockwise } from '@phosphor-icons/react';
import { Button } from '@/components/ui/Button';

export default function WorkspaceError() {
  return <div role="alert" className="mx-auto flex min-h-[52vh] max-w-lg flex-col items-start justify-center gap-4">
    <h1>No pudimos abrir esta sección</h1>
    <p>Volvé a cargarla. Si el problema sigue, podés entrar a otra sección desde el menú.</p>
    <Button onClick={() => window.location.reload()}><ArrowClockwise size={17} aria-hidden="true" /> Volver a cargar</Button>
  </div>;
}
