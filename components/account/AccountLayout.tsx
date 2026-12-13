'use client';

import { WorkspaceLink as Link, useWorkspacePath } from '@/components/layout/WorkspaceLink';
import type { ReactNode } from 'react';
import { NightSky } from '@/components/motion/NightSky';
import { ArrowLeft, ArrowRight } from '@phosphor-icons/react';
import { CompanionPicker, CompanionPortrait } from '@/components/ui/Companion';

const routes = [
  ['profile','Perfil'],
  ['export','Exportar datos'],
  ['research-opt-out','Investigación'],
  ['delete','Eliminar cuenta'],
];

export default function AccountLayout({ children }: { children: ReactNode }) {
  const pathname = useWorkspacePath();
  const root = pathname === '/settings';
  return <div className="open-spread account-room" data-overview={root}>
    <div className="ink-plate ink-stage account-plate">
      <NightSky />
      {root ? <h1>Configuración</h1> : <Link href="/settings" className="account-back"><ArrowLeft size={18} /> Configuración</Link>}
      <CompanionPortrait />
      {root ? <div id="avatar"><CompanionPicker /></div> : (
        <nav aria-label="Opciones de la cuenta">
          {routes.map(([slug, name]) => {
            const href = '/settings/' + slug;
            return <Link key={slug} href={href} aria-current={pathname === href ? 'page' : undefined}>
              {name}<ArrowRight size={16} aria-hidden="true" />
            </Link>;
          })}
        </nav>
      )}
    </div>
    <div className="sheet-body account-body">{children}</div>
  </div>;
}
