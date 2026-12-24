'use client';

import { ArrowClockwise } from '@phosphor-icons/react';
import { Button } from '@/components/ui/Button';
import { Stage } from '@/components/ui/Stage';

export default function WorkspaceError() {
  return <div role="alert"><Stage figure="wondering" history={false}>
    <h1>No pudimos abrir <b>esta sección.</b></h1>
    <p>Volvé a cargarla. Si sigue igual, podés entrar a otra desde el menú.</p>
    <div className="acts"><Button onClick={() => window.location.reload()}><ArrowClockwise size={19} aria-hidden="true" /> Volver a cargar</Button></div>
  </Stage></div>;
}
