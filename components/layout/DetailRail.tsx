'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from '@phosphor-icons/react';
import styles from './DetailRail.module.css';

const Target = createContext<HTMLElement | null>(null);

/** The active tab can borrow its illustration's column on wide screens.
 * Keep a single copy of each source and return it inline on small screens. */
export function RailProvider({ target, children, minimum = 1024 }: { target: HTMLElement | null; children: ReactNode; minimum?: number }) {
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const query = window.matchMedia?.(`(min-width:${minimum}px) and (min-height:580px)`);
    if (!query) return;
    const sync = () => setWide(query.matches);
    sync();
    query.addEventListener?.('change', sync);
    return () => query.removeEventListener?.('change', sync);
  }, [minimum]);
  return <Target.Provider value={wide ? target : null}>{children}</Target.Provider>;
}

export function DetailRail({ id, title, close, children }: {
  id: string; title: string; close: () => void; children: ReactNode;
}) {
  const target = useContext(Target);
  const panel = <section className={styles.panel} id={id} aria-label={title} data-beside={Boolean(target)}
    onKeyDown={event => {
      if (event.key === 'Escape' && !event.defaultPrevented) { event.preventDefault(); close(); }
    }}>
    {target && <div className={styles.top}>
      <span>{title}</span>
      <button type="button" aria-label="Cerrar detalle" onClick={close}><X size={19} aria-hidden="true" /></button>
    </div>}
    <div>{children}</div>
  </section>;
  return target ? createPortal(panel, target) : panel;
}
