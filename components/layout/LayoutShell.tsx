'use client';

import { useMotionPaused } from '@/components/motion/AmbientMotion';
import type { ReactNode } from 'react';
import { TabBar } from './TabBar';
import { TopBar } from './TopBar';
import { WorkspaceTransition } from './WorkspaceTransition';

export function LayoutShell({ children }: { children: ReactNode }) {
  const paused = useMotionPaused();
  return (
    <div className="workspace" data-paused={paused || undefined}>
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
