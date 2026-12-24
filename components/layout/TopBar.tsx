'use client';

import ExitLink from 'next/link';
import { usePathname } from 'next/navigation';
import { Companion } from '@/components/ui/Companion';
import { useExamplePath, WorkspaceLink as Link } from '@/components/layout/WorkspaceLink';
import { useState } from 'react';
import { SignOut } from '@phosphor-icons/react';
import { useAuth } from '@/lib/providers/auth-context';
import { Brand } from './Brand';
import { InsideLink } from './InsideLink';
import { Sidebar } from './Sidebar';

export function TopBar() {
  const { user, signOut } = useAuth();
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState(false);
  const example = useExamplePath();
  const webExample = usePathname() === '/interior';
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
      {example && <span role="status" className="workspace-example">Datos ficticios
        {webExample && <ExitLink href="/" aria-label="Salir del ejemplo" prefetch={false}>Salir</ExitLink>}
      </span>}
      <Sidebar />
      <div className="session-links">
        {!example && <InsideLink />}
        <Link href="/settings" aria-label="Mi cuenta" className="workspace-account lg:hidden"><Companion /></Link>
        {user && !example && <button onClick={() => void leaveAccount()} disabled={signingOut} aria-label="Cerrar sesión" className="workspace-account" title="Cerrar sesión"><SignOut size={19} aria-hidden="true" /></button>}
      </div>
    </header>
    {signOutError && <p role="alert" className="notice bar-notice">No pudimos cerrar la sesión. Comprobá la conexión y volvé a intentar.</p>}
    {!example && isDemo && <div role="status" className="workspace-demo">Ejemplo local · datos ficticios, sin análisis real ni guardado.</div>}
  </>;
}
