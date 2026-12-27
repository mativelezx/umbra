'use client';

import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { CaretDown, Folder, GearSix, HandPointing, Lightbulb, Prohibit, X, type Icon } from '@phosphor-icons/react';
import { STEP_DETAILS, STEP_ROWS } from '@/lib/steps/step-details';
import type { StepName, StepRow } from '@/types';
import styles from './StepDetails.module.css';

const icons: Record<StepRow, Icon> = {
  does: HandPointing, goes: Folder, processed: GearSix, inferred: Lightbulb, notInferred: Prohibit,
};
const GAP = 10;

/** What happens with this step, one touch away. Closed it is only a line of
 * text; open it stands over the page, so nothing around it ever moves. */
export function StepDetails({ step, small, children }: {
  step: StepName;
  small?: boolean;
  /** What the screen already explained about its own sources, under the rows. */
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const detail = STEP_DETAILS[step];

  useLayoutEffect(() => { if (open) dialog.current?.showModal?.(); }, [open]);
  // Beside its button on a wide screen. A phone ignores this and uses a sheet.
  useEffect(() => {
    if (!open) return;
    const place = () => {
      const panel = dialog.current;
      const from = trigger.current?.getBoundingClientRect();
      if (!panel || !from) return;
      const lowest = window.innerHeight - GAP - panel.offsetHeight;
      const farthest = window.innerWidth - GAP - panel.offsetWidth;
      const below = from.bottom + GAP;
      const above = from.top - GAP - panel.offsetHeight;
      let left = from.left;
      let top = below <= lowest ? below : above;
      // Neither fits in a low window: it goes to the side with room.
      if (top < GAP) {
        top = lowest;
        left = from.right + GAP <= farthest ? from.right + GAP : from.left - GAP - panel.offsetWidth;
      }
      panel.style.setProperty('--panel-top', `${Math.max(GAP, top)}px`);
      panel.style.setProperty('--panel-left', `${Math.max(GAP, Math.min(left, farthest))}px`);
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, { passive: true });
    // Its own details change the height. `toggle` does not bubble.
    const panel = dialog.current;
    panel?.addEventListener('toggle', place, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place);
      panel?.removeEventListener('toggle', place, true);
    };
  }, [open]);

  return <>
    <button ref={trigger} type="button" className={styles.trigger} data-small={small || undefined} aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}>
      Qué pasa con esto <CaretDown size={small ? 12 : 14} weight="bold" aria-hidden="true" />
    </button>
    {open && createPortal(<dialog ref={dialog} className={`window ${styles.panel}`} aria-labelledby={title} onClose={() => setOpen(false)}
      onClick={event => {
        // The dark around the panel belongs to the dialog too.
        const box = event.currentTarget.getBoundingClientRect();
        if (event.target === event.currentTarget && (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom)) event.currentTarget.close();
      }}>
      <header><h2 id={title}>Qué pasa con esto</h2>
        <button type="button" aria-label="Cerrar" onClick={() => dialog.current?.close()}><X size={18} aria-hidden="true" /></button></header>
      <dl className={styles.rows}>{STEP_ROWS.map(([row, name]) => {
        const Sign = icons[row];
        return <div key={row} data-row={row} data-concludes={(row === 'inferred' && detail.concludes) || undefined}>
          <dt><Sign size={21} aria-hidden="true" />{name}</dt><dd>{detail[row]}</dd>
        </div>;
      })}</dl>
      {process.env.NEXT_PUBLIC_DEMO_MODE === 'true' && <p className={styles.demo}>Este ejemplo no envía ni guarda nada. Así funciona con una cuenta.</p>}
      {children && <div className={styles.more}>{children}</div>}
    </dialog>, document.body)}
  </>;
}
