'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, type TouchEvent } from 'react';
import { useSpring } from 'framer-motion';
import { useMotionPaused } from './AmbientMotion';

/** Horizontal page gestures are shortcuts. Leave the screen edges, vertical
 * scroll, multi-touch, form controls and text selection to the browser. */
export function usePageTurn(index: number, enabled: boolean, step: (by: -1 | 1) => void) {
  const origin = useRef<{ x: number; y: number } | null>(null);
  const previous = useRef(index);
  const paused = useMotionPaused();
  const x = useSpring(0, { stiffness: 340, damping: 28, mass: .74, restDelta: .15 });
  const canMove = useCallback(() => !paused && window.matchMedia?.('(prefers-reduced-motion: no-preference)').matches, [paused]);

  useEffect(() => {
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const stop = () => { if (media?.matches || paused) x.jump(0); };
    stop();
    media?.addEventListener?.('change', stop);
    return () => media?.removeEventListener?.('change', stop);
  }, [paused, x]);

  useLayoutEffect(() => {
    if (enabled && index !== previous.current && canMove()) {
      x.jump(Math.sign(index - previous.current) * 13);
      x.set(0);
    } else x.jump(0);
    previous.current = index;
  }, [canMove, enabled, index, x]);

  function cancel() {
    origin.current = null;
    x.set(0);
  }

  function onTouchStart(event: TouchEvent) {
    const point = event.touches[0];
    if (!enabled || event.touches.length !== 1 || point.clientX < 23 || point.clientX > window.innerWidth - 23
      || (event.target instanceof Element && event.target.closest('input,textarea,select,[contenteditable="true"]'))) {
      cancel();
      return;
    }
    origin.current = { x: point.clientX, y: point.clientY };
  }
  function onTouchMove(event: TouchEvent) {
    const start = origin.current;
    if (!start) return;
    const point = event.touches[0];
    if (event.touches.length !== 1 || window.getSelection()?.toString()) return cancel();
    const dx = point.clientX - start.x;
    const dy = point.clientY - start.y;
    if (Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)) return cancel();
    if (Math.abs(dx) > 9 && canMove()) x.set(14 * Math.tanh(dx / 68));
  }
  function onTouchEnd(event: TouchEvent) {
    const start = origin.current;
    cancel();
    if (!start || !enabled || event.touches.length || window.getSelection()?.toString()) return;
    const dx = event.changedTouches[0].clientX - start.x;
    const dy = event.changedTouches[0].clientY - start.y;
    if (Math.abs(dx) > Math.max(60, 1.8 * Math.abs(dy))) step(dx < 0 ? 1 : -1);
  }

  return enabled ? { onTouchStart, onTouchMove, onTouchEnd, onTouchCancel: cancel,
    style: { x, touchAction: 'pan-y pinch-zoom' as const } } : {};
}
