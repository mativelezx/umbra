import type { ReactNode } from 'react';
import { Brand } from '@/components/layout/Brand';
import { InkPrint, type PrintName } from '@/components/motion/InkPrint';

interface RoomProps {
  name: string;
  art: PrintName;
  children: ReactNode;
  className?: string;
}

/** The plate only reflects the stage of the journey. Its contents never depend
 * on an answer, an inferred emotion or a model's interpretation. */
export function WritingRoom({ name, art, children, className = '' }: RoomProps) {
  return <div className="focus-backdrop">
    <main className="writing-room">
      <header className="writing-cover">
        <Brand />
        <InkPrint art={art} priority />
        <span>{name}</span>
      </header>
      <div className={`focus-entry writing-page ${className}`}>{children}</div>
    </main>
  </div>;
}
