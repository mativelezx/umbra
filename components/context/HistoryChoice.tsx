'use client';

import type { ReactNode } from 'react';
import { ChatText, User } from '@phosphor-icons/react';
import styles from './Context.module.css';

/** What the assistant may use is the central decision of the product. The
 * chat and the scripted examples offer it with the same control and icons. */
export function HistoryChoice({ enabled, onChange, busy, history = 'Con mi historia', message = 'Solo mi mensaje', children }: {
  enabled: boolean; onChange: (value: boolean) => void; busy?: boolean; history?: string; message?: string; children?: ReactNode;
}) {
  const choices = [{ on: true, label: history, Icon: User }, { on: false, label: message, Icon: ChatText }];
  return <div className={styles.choice} data-on={enabled}>
    <div role="radiogroup" aria-label="Qué usa el chat para responder">
      {choices.map(({ on, label, Icon }) => <button key={label} type="button" role="radio" disabled={busy}
        aria-checked={enabled === on} tabIndex={enabled === on ? 0 : -1} onClick={() => { if (enabled !== on) onChange(on); }}
        onKeyDown={event => {
          if (!['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
          event.preventDefault();
          onChange(!on);
          event.currentTarget.parentElement?.querySelectorAll('button')[on ? 1 : 0].focus();
        }}>
        <Icon size={17} weight={enabled === on ? 'fill' : 'regular'} aria-hidden="true" />{label}
      </button>)}
    </div>
    {children}
  </div>;
}
