'use client';

import { useEffect, useRef, useState } from 'react';
import { useMotionPaused } from '@/components/motion/AmbientMotion';
import { PageTurn } from './PageTurn';

/** One silent four-second gesture. The actual request controls the waiting state. */
export function AnalysisFilm() {
  const paused = useMotionPaused();
  const video = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const node = video.current;
    if (!node || !window.matchMedia) return;
    const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
    let live = true;
    function sync() {
      if (!node) return;
      if (!paused && motion.matches && document.visibilityState === 'visible') {
        if (node.ended) return;
        if (!node.getAttribute('src')) node.src = '/sierras/paginas.mp4';
        node.play()?.catch(() => { if (live && node.paused) setReady(false); });
      } else {
        node.pause();
        if (paused || !motion.matches) setReady(false);
      }
    }
    motion.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    sync();
    return () => {
      live = false;
      motion.removeEventListener('change', sync);
      document.removeEventListener('visibilitychange', sync);
      node.pause();
    };
  }, [paused]);
  return <div className="analysis-film" data-paused={paused || undefined} aria-hidden="true">
    {!ready && <PageTurn />}
    <video ref={video} muted playsInline preload="none" tabIndex={-1} onPlaying={() => setReady(true)} onError={() => setReady(false)} hidden={!ready} />
  </div>;
}
