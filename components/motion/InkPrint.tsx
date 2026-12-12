'use client';

import Image from 'next/image';
import { MotionToggle, useAmbientMotion } from './AmbientMotion';
import { LivingInk } from './LivingInk';

export type PrintName = 'libro' | 'lechuza' | 'laguna' | 'salto' | 'condor' | 'encuentro';

export function InkPrint({ art, className = '', priority = false }: { art: PrintName; className?: string; priority?: boolean }) {
  const scene = useAmbientMotion();
  return (
    <div className={`ink-print ${className}`} ref={scene.ref} data-playback={scene.motion}>
      <div key={art} className="ink-print-frame">
        <Image unoptimized priority={priority} src={`/sierras/${art}.webp`} width={1536} height={1024} alt="" draggable={false} />
        <LivingInk art={art} motion={scene.motion} />
      </div>
      <MotionToggle scene={scene} />
    </div>
  );
}
