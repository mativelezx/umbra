import type { ReactNode } from 'react';
import { Stage } from '@/components/ui/Stage';
import type { FigureName } from '@/types';
import { Brand } from './Brand';
import styles from './LonePage.module.css';

/** A page outside the workspace with one thing to say: lost, broken, gone. */
export function LonePage({ figure, history, children }: { figure: FigureName; history?: boolean; children: ReactNode }) {
  return <main className={styles.page}>
    <Brand />
    <Stage figure={figure} history={history} priority>{children}</Stage>
    <p className={styles.care}>Umbra no es terapia. Si estás en crisis: 135 (CABA y GBA), 911 o 0800-999-0091 (Argentina, 24 horas).</p>
  </main>;
}
