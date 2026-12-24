import type { InputHTMLAttributes, ReactNode } from 'react';
import { Check } from '@phosphor-icons/react/dist/ssr';

interface TickProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  children: ReactNode;
}

/** A yes that only the person can give: paper until they do, then black. */
export function Tick({ children, className = '', ...input }: TickProps) {
  return <label className={`tick ${className}`}>
    <input type="checkbox" className="hit" {...input} />
    <span aria-hidden="true"><Check size={15} weight="bold" /></span>
    <span>{children}</span>
  </label>;
}
