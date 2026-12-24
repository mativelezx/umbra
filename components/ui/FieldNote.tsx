import type { ReactNode } from 'react';
import { WarningCircle } from '@phosphor-icons/react/dist/ssr';

/** One line under a field. A mistake takes the place of the hint. */
export function FieldNote({ id, error, children }: { id: string; error?: string; children?: ReactNode }) {
  if (error) return <p id={id} data-error=""><WarningCircle size={19} weight="fill" aria-hidden="true" /> {error}</p>;
  return children ? <p id={id}>{children}</p> : null;
}
