'use client';

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useWorkspaceArrival } from '@/components/motion/MotionProvider';
import { lampCircle } from '@/components/ui/Lamp';
import { BrandMark } from './BrandMark';
import { BrandWordmark } from './BrandWordmark';
import { PageSlot } from './PageSlot';
import { useWorkspacePath } from './WorkspaceLink';

/** Covers the change of room once: the light opens on the scene of the page
 * that arrives and grows until it reaches the edges. */
export function WorkspaceTransition({ children }: { children: ReactNode }) {
  const pathname = useWorkspacePath();
  const arrival = useWorkspaceArrival();
  const previous = useRef(pathname);
  const ref = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const [portal, setPortal] = useState<HTMLElement | null>(null);

  useEffect(() => {
    const changed = previous.current !== pathname;
    previous.current = pathname;
    const surface = ref.current;
    if (!changed || !surface?.animate || !window.matchMedia?.('(prefers-reduced-motion: no-preference)').matches) return;
    // The next section comes into focus, like everything Umbra shows.
    const animation = surface.animate([
      { filter: 'blur(16px)', opacity: .15 },
      { filter: 'blur(0)', opacity: 1 },
    ], { duration: 460, easing: 'cubic-bezier(.2,.8,.2,1)' });
    return () => animation.cancel();
  }, [pathname]);

  // Before the first paint, so the page is never seen, hidden and seen again.
  useLayoutEffect(() => { setPortal(document.body); }, []);
  useLayoutEffect(() => {
    const node = ref.current;
    const overlay = overlayRef.current;
    if (!node || !overlay || !arrival || arrival.current.entered) return;
    arrival.current.entered = true;
    // Only for someone who comes from another page of Umbra. An address that
    // was opened, reloaded or points at a section is shown right away.
    if (window.location.pathname === arrival.current.opened || window.location.hash) return;
    if (typeof window.matchMedia !== 'function' || typeof node.animate !== 'function') return;
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (preference.matches || window.matchMedia('print').matches
      || document.visibilityState !== 'visible' || node.contains(document.activeElement)) return;

    const frame = node.closest<HTMLElement>('.workspace') ?? node;
    const animations: Animation[] = [];
    const cancel = () => {
      overlay.dataset.transitionState = 'quiet';
      animations.forEach(animation => animation.cancel());
      animations.length = 0;
    };
    const onPreference = () => { if (preference.matches) cancel(); };
    const onVisibility = () => { if (document.visibilityState !== 'visible') cancel(); };

    // The page is clipped, not remounted, and the brand waits behind it. Any
    // deliberate interaction ends it at once; no timers or requests.
    overlay.dataset.transitionState = 'active';
    try {
      const box = frame.getBoundingClientRect();
      const moon = overlay.querySelector('.brand-mark')?.getBoundingClientRect();
      const lamp = lampCircle(frame);
      const lit = lamp && lamp.y - box.top < window.innerHeight ? lamp
        : { x: moon ? moon.left + moon.width / 2 : window.innerWidth / 2, y: box.top + window.innerHeight / 2, r: 0 };
      const x = lit.x - box.left;
      const y = lit.y - box.top;
      const reach = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
      const light = (r: number) => `circle(${Math.ceil(r)}px at ${Math.round(x)}px ${Math.round(y)}px)`;
      // Not quite opaque: Chrome skips painting what an opaque box would cover
      // and does it by its corners, which left a black square around the light.
      const opacity = .999;
      const entrance = frame.animate([
        { clipPath: light(lit.r), opacity, offset: 0 },
        { clipPath: light(lit.r), opacity, offset: .45, easing: 'cubic-bezier(.6,0,.2,1)' },
        { clipPath: light(reach), opacity, offset: 1 },
      ], { duration: 1240, iterations: 1, fill: 'none' });
      animations.push(entrance);
      const settle = { duration: 520, easing: 'cubic-bezier(.16,1,.3,1)' };
      const rise = overlay.querySelector('.brand-moon');
      const wordmark = overlay.querySelector('.brand-wordmark');
      if (typeof rise?.animate === 'function') animations.push(rise.animate([{ transform: 'translateY(16px)', opacity: 0 }, { transform: 'none', opacity: 1 }], settle));
      if (typeof wordmark?.animate === 'function') animations.push(wordmark.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], settle));
      entrance.onfinish = cancel;
    }
    catch { cancel(); } // Unsupported animation APIs must never block a page.

    preference.addEventListener('change', onPreference);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('beforeprint', cancel);
    node.addEventListener('focusin', cancel);
    document.addEventListener('pointerdown', cancel, true);
    document.addEventListener('keydown', cancel, true);
    return () => {
      cancel();
      preference.removeEventListener('change', onPreference);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('beforeprint', cancel);
      node.removeEventListener('focusin', cancel);
      document.removeEventListener('pointerdown', cancel, true);
      document.removeEventListener('keydown', cancel, true);
    };
  }, [pathname, portal, arrival]);

  return <>
    <div ref={ref} className="workspace-transition"><PageSlot>{children}</PageSlot></div>
    {portal && createPortal(<div ref={overlayRef} className="workspace-brand-transition" data-transition-state="quiet" aria-hidden="true">
      <div className="workspace-transition-brand"><BrandMark /><BrandWordmark /></div>
    </div>, portal)}
  </>;
}
