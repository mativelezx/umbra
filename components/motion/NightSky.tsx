'use client';

import { useEffect, useRef } from 'react';
import { useMotionPaused } from './AmbientMotion';
import styles from './NightSky.module.css';

// Fixed coordinates keep server and browser in agreement. This layer is
// decorative, never a graph of answers or personality measurements.
const dust = Array.from({ length: 62 }, (_, i) => ({
  x: ((i + 1) * 37.81 + i * i * .415) % 100, y: ((i + 1) * 59.7 + i * i * .014) % 100,
}));

export function NightSky() {
  const ref = useRef<HTMLDivElement>(null);
  const paused = useMotionPaused();
  useEffect(() => {
    const sky = ref.current;
    const stage = sky?.parentElement;
    const fine = window.matchMedia?.('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
    if (!sky || !stage || !fine || paused) return;
    let frame = 0;
    function follow(e: PointerEvent) {
      if (frame || !fine?.matches || e.pointerType !== 'mouse' || !sky || !stage) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const box = stage.getBoundingClientRect();
        if (!box.width || !box.height) return;
        const x = (e.clientX - box.left) / box.width - .5;
        const y = (e.clientY - box.top) / box.height - .5;
        sky.style.setProperty('--cloud-x', x * 78 + 'px');
        sky.style.setProperty('--cloud-y', y * 78 + 'px');
      });
    }
    function center() {
      cancelAnimationFrame(frame);
      frame = 0;
      sky?.style.removeProperty('--cloud-x');
      sky?.style.removeProperty('--cloud-y');
    }
    stage.addEventListener('pointermove', follow, { passive: true });
    stage.addEventListener('pointerleave', center);
    fine.addEventListener?.('change', center);
    return () => {
      stage.removeEventListener('pointermove', follow);
      stage.removeEventListener('pointerleave', center);
      fine.removeEventListener?.('change', center);
      center();
    };
  }, [paused]);
  return <div ref={ref} className={styles.sky} data-still={paused || undefined} aria-hidden="true">
    <div className={styles.mist} />
    <svg width="100%" height="100%" fill="white">
      {dust.map(({ x, y }, i) => <circle key={i} cx={x.toFixed(2) + '%'} cy={y.toFixed(2) + '%'} r={i % 9 === 0 ? '1.1' : '.65'} opacity={.18 + i % 6 * .073} />)}
    </svg>
  </div>;
}
