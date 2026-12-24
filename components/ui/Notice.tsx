import type { ReactNode } from 'react';
import { CheckCircle, WarningCircle } from '@phosphor-icons/react/dist/ssr';

/** What just happened, in one or two sentences. */
export function Notice({ error = false, children }: { error?: boolean; children: ReactNode }) {
  const Icon = error ? WarningCircle : CheckCircle;
  return <div role={error ? 'alert' : 'status'} className="notice">
    <Icon size={23} weight="fill" aria-hidden="true" /><div>{children}</div>
  </div>;
}
