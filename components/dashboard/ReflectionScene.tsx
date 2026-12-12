'use client';

import { useAmbientMotion, MotionToggle } from '@/components/motion/AmbientMotion';
import { LivingInk } from '@/components/motion/LivingInk';
import Image from 'next/image';
import styles from './DashboardExperience.module.css';

import { useViewPreference } from '@/components/layout/WorkspaceViews';
import { chapterPlate } from '@/components/ui/ChapterPlate';

/** Local illustration playback only. Never starts a reading or changes account data. */
export function ReflectionScene({ active = 0, onRead }: { active?: number; onRead?: () => void }) {
  const [chapter] = useViewPreference('chapter', 0);
  const [continuous] = useViewPreference('continuous', false);
  const plate = active === 1 ? chapterPlate(continuous ? 0 : chapter) : active === 0 ? '/sierras/laguna.webp' : '/sierras/lechuza.webp';
  const label = ['Ver mi cuestionario', 'Ir a mi lectura', 'Ver otras miradas'][active];
  const scene = useAmbientMotion();
  const art = plate.slice('/sierras/'.length, -5);
  return (
    <div ref={scene.ref} className={`reflection-scene ${styles.scene}`} data-scene-motion={scene.motion}>
      <button type="button" className={styles.imageLink} onClick={onRead} title={label} aria-label={label}>
        <Image key={plate} src={plate} width={1536} height={1024} alt="" unoptimized priority />
        <LivingInk art={art} motion={scene.motion} key={art} />
        {active === 0 && <svg viewBox="0 0 1536 1024" aria-hidden="true" fill="none" stroke="#fff" strokeWidth="2">
          <g transform="translate(768 854)">
            {[0,1,2].map(i => <ellipse key={i} cx="0" cy="0" rx="434" ry="27" style={{ animationDelay: i * -2 + 's' }} />)}
          </g>
        </svg>}
      </button>
      <MotionToggle scene={scene} className={styles.pause} />
    </div>
  );
}
