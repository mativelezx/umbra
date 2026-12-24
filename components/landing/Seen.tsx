'use client';

import { useEffect, useRef, type ReactNode } from 'react';

/** Marks a block once it enters the screen, so CSS can bring it into focus a
 * single time. Without JavaScript or with reduced motion it is simply there. */
export function Seen({ children, className, as: Tag = 'div' }: { children: ReactNode; className?: string; as?: 'div' | 'li' }) {
  const node = useRef<HTMLElement>(null);
  useEffect(() => {
    const element = node.current;
    if (!element || typeof IntersectionObserver === 'undefined'
      || !window.matchMedia?.('(prefers-reduced-motion: no-preference)').matches) return;
    if (element.getBoundingClientRect().top < window.innerHeight * .8) return;
    element.dataset.seen = 'no';
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      element.dataset.seen = 'yes';
      observer.disconnect();
    }, { rootMargin: '0px 0px -18% 0px' });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return Tag === 'li' ? <li ref={node as React.RefObject<HTMLLIElement>} className={className}>{children}</li>
    : <div ref={node as React.RefObject<HTMLDivElement>} className={className}>{children}</div>;
}
