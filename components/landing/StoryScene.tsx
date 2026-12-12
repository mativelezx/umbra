import Image from 'next/image';
import { LivingInk } from '@/components/motion/LivingInk';
import styles from './Landing.module.css';

const scenes = [
  { id: 'questions', art: 'libro', springs: [[755, 871]], stars: [[585, 53], [526, 82], [660, 93]] },
  { id: 'reading', art: 'lechuza', springs: [[117, 665], [1417, 665]], stars: [[713, 62], [792, 66], [833, 107]] },
  { id: 'activities', art: 'salto', springs: [[802, 885]], stars: [[575, 86], [1169, 77], [630, 60]] },
] as const;

/** All coordinates are in the original print's plane. Neither pointer input nor
 * animation distorts the artwork. Only the ink, reflected light and sky move. */
export function StoryScene({ selected, motion }: { selected: number; motion: 'running' | 'paused' | 'reduced' }) {
  const scene = scenes[selected];
  return (
    <span className={styles.storyScene} data-story-scene={scene.id} aria-hidden="true">
      <span className={styles.sky}>
        {Array.from({ length: 64 }, (_, i) => (
          <i key={i} style={{ left: (i * 77.9 + 8) % 99 + '%', top: (i * i * 2.93 + 18) % 93 + '%', animationDelay: -i * .67 + 's' }} />
        ))}
      </span>
      <span className={styles.print} key={scene.id}>
        <Image src={`/sierras/${scene.art}.webp`} width={1536} height={1024} alt="" draggable={false}
          unoptimized priority={selected === 0} loading={selected === 0 ? undefined : 'eager'} />
        <LivingInk art={scene.art} motion={motion} />
        <svg viewBox="0 0 1536 1024" fill="none" focusable="false">
          {scene.stars.map(([x, y]) => (
            <g key={x} transform={`translate(${x} ${y})`}>
              <path className={styles.glint} fill="white" d="M0-30L2-2L21 0L2 2L0 30L-2 2L-21 0L-2-2Z" />
            </g>
          ))}
          {scene.springs.map(([x, y]) => (
            <g key={x} transform={`translate(${x} ${y})`}>
              {[0, 1, 2].map(index => (
                <ellipse key={index} className={styles.ring} cx="0" cy="0" rx={selected === 1 ? 114 : 362} ry="24" stroke="white" strokeWidth="2"
                  style={{ animationDelay: index * -1.4 + 's' }} />
              ))}
            </g>
          ))}
          {selected === 0 && (
            <g strokeWidth="2.2" strokeLinecap="round">
              {Array.from({ length: 18 }, (_, i) => (
                <path key={i} className={styles.stream} d={`M${733 + i * 3.3} 694 q-8 40 -3 158`}
                  stroke={i % 4 === 0 ? 'black' : 'white'} style={{ animationDelay: -i * .13 + 's' }} />
              ))}
            </g>
          )}
        </svg>
      </span>
    </span>
  );
}
