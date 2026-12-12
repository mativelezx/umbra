'use client';

import { Companion } from '@/components/ui/Companion';
import Link from 'next/link';
import { useState } from 'react';
import { SignOut } from '@phosphor-icons/react';
import { useAuth } from '@/lib/providers/auth-context';
import { Brand } from './Brand';
import { Sidebar } from './Sidebar';

export function TopBar() {
  const { user, signOut } = useAuth();
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState(false);
  const isDemo = process.env.NEXT_PUBLIC_DEMO_MODE === 'true';
  async function leaveAccount() {
    if (signingOut) return;
    setSigningOut(true);
    setSignOutError(false);
    try {
      await signOut();
      // A full navigation discards private React state and cached route content.
      window.location.replace('/login');
    } catch {
      setSignOutError(true);
      setSigningOut(false);
    }
  }
  return <>
    <a href="#main-content" className="sr-only focus:not-sr-only focus:p-4">Ir al contenido</a>
    <header className="workspace-bar">
      <Brand href="/dashboard" />
      <Sidebar />
      <div className="session-links">
        <Link href="/settings" aria-label="Mi cuenta" className="workspace-account lg:hidden"><Companion /></Link>
        {user && <button onClick={() => void leaveAccount()} disabled={signingOut} aria-label="Cerrar sesión" className="workspace-account" title="Cerrar sesión"><SignOut size={19} aria-hidden="true" /></button>}
      </div>
    </header>
    {signOutError && <p role="alert" className="px-6 py-3 text-sm text-accent-rose">No pudimos cerrar la sesión. Comprobá la conexión y volvé a intentar.</p>}
    {isDemo && <div role="status" className="workspace-demo">Ejemplo local · datos ficticios, sin análisis real ni guardado.</div>}
  </>;
}
