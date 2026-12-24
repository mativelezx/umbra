import type { ReactNode } from 'react';
import Image from 'next/image';
import { artworkUrl } from '@/lib/artwork';
import type { FigureName } from '@/types';
import styles from './Lamp.module.css';

/** One light on one scene. The parent places it with `--cx`, `--cy` and `--r`
 * and turns it with `data-history`: on, it falls on the person and casts their
 * shadow; off, it is flat and fills the whole surface. Always decorative. */
export function Lamp({ figure, priority = false, className = '', children }: {
  figure: FigureName; priority?: boolean; className?: string; children?: ReactNode;
}) {
  return <div className={`${styles.lamp} ${className}`} data-lamp={figure} aria-hidden="true">
    <div className={styles.figure}>
      <Image key={figure + '-shadow'} className={styles.shadow} unoptimized priority={priority} src={artworkUrl(`layer-${figure}-shadow`)} width={1200} height={1200} alt="" draggable={false} />
      <Image key={figure} unoptimized priority={priority} src={artworkUrl(`layer-${figure}`)} width={1200} height={1200} alt="" draggable={false} />
      {children}
    </div>
  </div>;
}

/** The same scene as a still disc, for lists and headings. `soft` leaves the
 * person sharp and blurs the shadow: that part is somebody else's guess. */
export function LampDisc({ figure, wide = false, soft = false, className = '' }: {
  figure: FigureName; wide?: boolean; soft?: boolean; className?: string;
}) {
  return <span className={`${styles.disc} ${className}`} data-wide={wide || undefined} data-soft={soft || undefined} aria-hidden="true">
    <Image unoptimized src={artworkUrl(`layer-${figure}-shadow`)} width={1200} height={1200} alt="" draggable={false} />
    <Image unoptimized src={artworkUrl(`layer-${figure}`)} width={1200} height={1200} alt="" draggable={false} />
  </span>;
}

/** Where the first lamp under `root` falls, read from the figure it lights:
 * the same proportions as `.figure` in Lamp.module.css. */
export function lampCircle(root: ParentNode) {
  const box = root.querySelector('[data-lamp] > div')?.getBoundingClientRect();
  return box?.width ? { x: box.left + box.width * .515, y: box.top + box.width * .57, r: box.width / 2.72 } : null;
}
