import type { ReactNode } from 'react';

/** The root of a page that only shows one client component. That component's
 * code can arrive after React began reusing the server's HTML. React 19.2 then
 * starts it again and forgets which sibling it was, so no `useId` below it
 * matches the server's. Inside its own box it has no siblings to forget. The
 * box takes no part in the layout. */
export function PageRoot({ children }: { children: ReactNode }) {
  return <div className="contents">{children}</div>;
}
