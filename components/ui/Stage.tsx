import type { ReactNode } from 'react';
import type { FigureName } from '@/types';
import { Lamp } from './Lamp';
import styles from './Stage.module.css';

/** The card that opens a screen: one scene under the light and the words beside
 * it. It is black while it stands on the person's history and blank without it.
 * `tall` keeps the scene at the top when the card holds more than one screen. */
export function Stage({ figure, history = true, tall = false, priority = false, children, after, className = '' }: {
  figure: FigureName; history?: boolean; tall?: boolean; priority?: boolean; children: ReactNode; after?: ReactNode; className?: string;
}) {
  return <div className={`${styles.frame} ${className}`}>
    <div className={styles.stage} data-history={history} data-tone={history ? 'black' : 'white'} data-tall={tall || undefined}>
      <Lamp key={figure} figure={figure} priority={priority} />
      <div className={styles.words}>{children}</div>
      {after}
    </div>
  </div>;
}
