import type { ReactNode } from 'react';
import { Lamp } from '@/components/ui/Lamp';
import type { FigureName } from '@/types';
import { Brand } from './Brand';
import styles from './Room.module.css';

interface RoomProps {
  figure: FigureName;
  /** Black when what the person said is here, blank when it is not. */
  history?: boolean;
  title: ReactNode;
  text?: ReactNode;
  /** Under the phrase, on the same card. */
  extra?: ReactNode;
  /** A journey keeps where you are above and the ways out below. */
  bar?: ReactNode;
  foot?: ReactNode;
  wide?: boolean;
  /** Every step starts at the same height, so what stays put does not jump. */
  steady?: boolean;
  note?: ReactNode;
  children: ReactNode;
}

/** Every screen before the workspace: what the light falls on, and a sheet to
 * read or fill in. */
export function Room({ figure, history = true, title, text, extra, bar, foot, wide = false, steady = false, note, children }: RoomProps) {
  return <main className={styles.room} data-journey={!!bar || undefined}>
    <div className={styles.scene} data-history={history} data-tone={history ? 'black' : 'white'}>
      <Lamp key={figure} figure={figure} priority />
      <Brand />
      <div className={styles.words}>
        <div><p className="voice">{title}</p>{text && <p>{text}</p>}</div>
        {extra}
      </div>
    </div>
    <div className={styles.sheet} data-wide={wide || undefined} data-steady={steady || undefined}>
      {bar && <div className={styles.bar}>{bar}</div>}
      <div className={styles.page}>{children}</div>
      {note && <p className={styles.note}>{note}</p>}
      {foot && <footer className={styles.foot}>{foot}</footer>}
    </div>
  </main>;
}

export const BOUNDARY = 'Prototipo académico de autoconocimiento. Las interpretaciones son de IA. No es terapia ni una evaluación psicológica.';
