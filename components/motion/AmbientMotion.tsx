'use client';

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Pause, Play } from '@phosphor-icons/react';

const PauseContext = createContext<ReturnType<typeof usePause> | null>(null);

function usePause() {
  return useState(false);
}

// A manual pause follows the visitor through client-side navigation. No
// persistence, sound or telemetry. System preferences always take precedence.
export function AmbientMotion({ children }: { children: ReactNode }) {
  const pause = usePause();
  return <PauseContext.Provider value={pause}>{children}</PauseContext.Provider>;
}

/** Gestures and counters also honor a manual pause, without adding a
 * visibility observer for every small control. */
export function useMotionPaused() {
  return useContext(PauseContext)?.[0] ?? false;
}

export function useAmbientMotion() {
  const ref = useRef<HTMLDivElement>(null);
  const fallback = usePause();
  const [paused, setPaused] = useContext(PauseContext) ?? fallback;
  const [visible, setVisible] = useState(false);
  const [pageVisible, setPageVisible] = useState(false);
  const [reduced, setReduced] = useState(true);

  useEffect(() => {
    const preference = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const updatePreference = () => setReduced(preference?.matches ?? true);
    const updateVisibility = () => setPageVisible(document.visibilityState === 'visible');
    updatePreference();
    updateVisibility();
    preference?.addEventListener?.('change', updatePreference);
    document.addEventListener('visibilitychange', updateVisibility);
    const observer = typeof IntersectionObserver !== 'function' ? null : new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting), { threshold: .05 },
    );
    if (observer && ref.current) observer.observe(ref.current);
    else if (ref.current) setVisible(true);
    return () => {
      observer?.disconnect();
      preference?.removeEventListener?.('change', updatePreference);
      document.removeEventListener('visibilitychange', updateVisibility);
    };
  }, []);

  const motion = reduced ? 'reduced' : !paused && visible && pageVisible ? 'running' : 'paused';
  return { ref, paused, setPaused, reduced, motion } as const;
}

export function MotionToggle({ scene, className }: { scene: ReturnType<typeof useAmbientMotion>; className?: string }) {
  const { reduced, paused, setPaused } = scene;
  const label = reduced ? 'Movimiento reducido activado' : paused ? 'Reproducir ilustración' : 'Pausar ilustración';
  return (
    <button type="button" disabled={reduced} aria-pressed={paused} onClick={() => setPaused(value => !value)}
      className={`motion-toggle ${className ?? ''}`} aria-label={label} title={label}>
      {paused || reduced ? <Play size={14} weight="fill" aria-hidden="true" /> : <Pause size={14} weight="fill" aria-hidden="true" />}
    </button>
  );
}
