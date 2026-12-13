'use client';

import { WorkspaceLink as Link } from '@/components/layout/WorkspaceLink';
import { useWorkspacePath } from './WorkspaceLink';
import { WorkspaceNav } from './WorkspaceNav';
import { Companion } from '@/components/ui/Companion';

export function Sidebar() {
  const pathname = useWorkspacePath();
  return (
    <nav aria-label="Navegación principal" className="workspace-sidebar">
      <WorkspaceNav />
      <Link href="/settings" aria-label="Mi cuenta" className="workspace-account" aria-current={pathname.startsWith('/settings') ? 'page' : undefined}>
        <Companion /><span>Mi cuenta</span>
      </Link>
    </nav>
  );
}
