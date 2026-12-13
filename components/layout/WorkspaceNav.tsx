'use client';

import { WorkspaceLink as Link } from '@/components/layout/WorkspaceLink';
import { useWorkspacePath } from './WorkspaceLink';

const items = [
  {
    href: '/dashboard', label: 'Hoy',
    ink: <>
      <path d="M2 16h20M6 20h12" />
      <path className="nav-accent" d="M6 16a6 6 0 0 1 12 0ZM12 3v3M3.5 7l2 2M20.5 7l-2 2" />
    </>,
  },
  {
    href: '/plan', label: 'Actividades',
    ink: <>
      <path d="M5.5 18h11a3 3 0 0 0 0-6h-9a3 3 0 0 1 0-6H14" />
      <circle cx="4" cy="18" r="2" fill="currentColor" />
      <path className="nav-accent" d="M14.5 8.5C15 4 18 2 22 2q-1 7-7.5 6.5Z" fill="currentColor" />
    </>,
  },
  {
    href: '/chat', label: 'Chat',
    ink: <>
      <path d="M4.1 16Q2 13.5 2.5 10C3.1 5.4 7 2.9 12.1 3c5.6.2 9.4 3.3 9.4 8.3 0 4.9-4.2 8.1-9.5 8.1q-2 0-3.8-.6L3 21Z" />
      <g className="nav-accent"><path d="M7.2 11.4q2.4-3 4.8 0t4.8 0" strokeWidth="1.8" /></g>
    </>,
  },
  {
    href: '/dashboard/perfil', label: 'Perfil',
    ink: <>
      <path d="M2 7c4.7 0 7.9.9 10 3 2.1-2.1 5.3-3 10-3v12c-4.4 0-7.7.5-10 2-2.3-1.5-5.6-2-10-2Z" />
      <path d="M12 10v11" />
      <path className="nav-accent" d="M7.5 6a4.6 4.6 0 0 1 9 0Z" strokeWidth="1.25" fill="currentColor" />
    </>,
  },
  {
    href: '/export', label: 'Informe',
    ink: <>
      <path d="M5 2.5h10L20 8v13.5H5ZM14.5 3v5.5H20" />
      <g className="nav-accent"><path d="M8.5 12.5h8M8.5 16.5h5" /></g>
    </>,
  },
];

export function WorkspaceNav({ mobile = false }: { mobile?: boolean }) {
  const pathname = useWorkspacePath();
  const selected = items.findIndex(item => pathname === item.href || (item.href === '/dashboard/perfil' && pathname === '/assessment'));
  return (
    <ul className="workspace-routes" data-active={selected}>
      {items.map(({ href, label, ink }, index) => (
        <li key={href}>
          <Link href={href} className="workspace-nav-item" aria-current={selected === index ? (pathname === href ? 'page' : 'location') : undefined}>
            <svg width={mobile ? 22 : 20} height={mobile ? 22 : 20} viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round">
              {ink}
            </svg>
            <span>{label}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
