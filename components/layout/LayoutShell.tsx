'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { PageSlot } from './PageSlot';
import { TabBar } from './TabBar';
import { TopBar } from './TopBar';
import { WorkspaceTransition } from './WorkspaceTransition';

/** The frame of the signed-in screens. The questionnaire takes the whole page:
 * it has its own way out and nothing next to it to go to by mistake. */
export function LayoutShell({ children }: { children: ReactNode }) {
  if (usePathname() === '/assessment') return <div className="workspace"><PageSlot>{children}</PageSlot></div>;
  return (
    <div className="workspace">
      <div className="workspace-body">
        <TopBar />
        <main id="main-content" tabIndex={-1} className="app-content workspace-content">
          <WorkspaceTransition>{children}</WorkspaceTransition>
        </main>
      </div>
      <TabBar />
    </div>
  );
}
