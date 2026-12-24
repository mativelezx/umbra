'use client';

import type { ReactNode } from 'react';

/** Where a frame shows the page the server sent. The page can arrive after its
 * frame. If it were a direct child of an element, React would start that
 * element again and, while reusing the server's HTML, count one box twice
 * (error 418 in React 19.2). A component can start again without counting.
 * It has to exist in the browser to do so: rendered only on the server it
 * would disappear and leave the page as a direct child again. */
export function PageSlot({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
