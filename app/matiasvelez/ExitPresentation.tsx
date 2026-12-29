'use client';

import { useState } from 'react';
import { useAuth } from '@/lib/providers/auth-context';

export function ExitPresentation({ disabled = false }: { disabled?: boolean }) {
  const { signOut } = useAuth();
  const [leaving, setLeaving] = useState(false);
  const [failed, setFailed] = useState(false);

  async function leave() {
    if (disabled || leaving) return;
    setLeaving(true);
    setFailed(false);
    try {
      await signOut();
      window.location.replace('/matiasvelez');
    } catch {
      setFailed(true);
      setLeaving(false);
    }
  }

  return <>
    <button className="text-act" type="button" onClick={leave} disabled={disabled || leaving}>
      {leaving ? 'Cerrando sesión…' : 'Cerrar sesión'}
    </button>
    {failed && <p role="alert">No pudimos cerrar la sesión. Volvé a intentar.</p>}
  </>;
}
