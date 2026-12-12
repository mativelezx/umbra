'use client';

import NumberFlow, { useIsSupported } from '@number-flow/react';
import { useMotionPaused } from './AmbientMotion';

const timing = { duration: 385, easing: 'cubic-bezier(.2,.7,.22,1)' };

/** Keep the whole phrase available to assistive tech as a single text node.
 * Only counts of actual actions can roll. Assessment scores stay static. */
export function ProgressCount({ value, before = '', after }: {
  value: number; before?: string; after: string;
}) {
  const paused = useMotionPaused();
  const supported = useIsSupported();
  if (!supported || paused) return <>{before + value + after}</>;
  return <>
    <span className="sr-only">{before + value + after}</span>
    <span aria-hidden="true" className="progress-count">
      {before}<NumberFlow locales="es-AR" value={value} respectMotionPreference
        transformTiming={timing} spinTiming={timing} opacityTiming={{ duration: 175 }} />{after}
    </span>
  </>;
}
