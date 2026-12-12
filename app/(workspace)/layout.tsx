import type { ReactNode } from 'react';
import { LayoutShell } from '@/components/layout/LayoutShell';
import { WorkspaceViews } from '@/components/layout/WorkspaceViews';

export default function WorkspaceLayout({ children }: { children: ReactNode }) {
  return <WorkspaceViews><LayoutShell>{children}</LayoutShell></WorkspaceViews>;
}
