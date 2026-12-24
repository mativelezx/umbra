'use client';

import type { ReactNode } from 'react';
import { ArrowLeft } from '@phosphor-icons/react';
import { WorkspaceLink as Link, useWorkspacePath } from '@/components/layout/WorkspaceLink';
import { PageSlot } from '@/components/layout/PageSlot';
import styles from './Account.module.css';

export default function AccountLayout({ children }: { children: ReactNode }) {
  return <div className={styles.account}>
    {useWorkspacePath() !== '/settings' && <Link href="/settings" className={styles.back}><ArrowLeft size={19} aria-hidden="true" /> Volver a mi cuenta</Link>}
    <PageSlot>{children}</PageSlot>
  </div>;
}
