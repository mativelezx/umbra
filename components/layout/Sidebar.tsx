'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { SidebarSimple, House, ChatCircle, Path, DownloadSimple, Gear } from '@phosphor-icons/react';
import { cn } from '@/lib/utils';
import { Brand } from './Brand';

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Mi resultado', description: 'Leé y explorá tu devolución', Icon: House },
  { href: '/plan', label: 'Actividades', description: 'Elegí un paso para probar', Icon: Path },
  { href: '/chat', label: 'Chat', description: 'Conversá sobre tu lectura', Icon: ChatCircle },
  { href: '/export', label: 'Informe', description: 'Llevate tu perfil en PDF', Icon: DownloadSimple },
] as const;

export function Sidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  return (
    <nav
      aria-label="Navegación principal"
      className="workspace-sidebar"
      data-collapsed={collapsed || undefined}
    >
      <div className="px-6 py-9">
        <Brand href="/dashboard" />
      </div>
      <button type="button" className="rail-switch" onClick={() => setCollapsed(!collapsed)}
        aria-label={collapsed ? 'Expandir menú' : 'Contraer menú'} aria-expanded={!collapsed}>
        <SidebarSimple size={21} aria-hidden="true" />
      </button>
      <ul className="flex flex-col gap-1 px-3">
        {NAV_ITEMS.map(({ href, label, description, Icon }) => {
          const active = pathname.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                title={collapsed ? label : undefined}
                className={cn(
                  'workspace-nav-item',
                  active
                    ? 'is-active'
                    : '',
                )}
                aria-current={active ? 'page' : undefined}
                aria-label={label}
                aria-describedby={`nav-help-${href.slice(1)}`}
              >
                <Icon size={24} weight={active ? 'fill' : 'regular'} aria-hidden="true" />
                <span><strong>{label}</strong><span id={`nav-help-${href.slice(1)}`} className="workspace-nav-description">{description}</span></span>
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="mt-auto px-6 py-6">
        <Link href="/settings" aria-label="Mi cuenta" title={collapsed ? "Mi cuenta" : undefined} className="workspace-account" aria-current={pathname.startsWith('/settings') ? 'page' : undefined}><Gear size={22} /><span>Mi cuenta</span></Link>

      </div>
    </nav>
  );
}
