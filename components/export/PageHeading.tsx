import type { ReactNode } from 'react';
import Image from 'next/image';
import { artworkUrl } from '@/lib/artwork';
import type { FigureName } from '@/types';

/** The person and their shadow. Eager, because a lazy image inside a hidden
 * section would never load and the PDF would print a gap. */
export function Figure({ name, size, wide }: { name: FigureName; size: number; wide?: boolean }) {
  return <span className="pdf-figure" data-wide={wide || undefined} aria-hidden="true" style={{ width: size, height: size }}>
    <Image unoptimized loading="eager" src={artworkUrl(`layer-${name}-shadow`)} width={1200} height={1200} alt="" />
    <Image unoptimized loading="eager" src={artworkUrl(`layer-${name}`)} width={1200} height={1200} alt="" />
  </span>;
}

/** Black heads a page of the person's own answers. White heads a proposal. */
export function PageHeading({ figure, yours, title, children }: {
  figure: FigureName; yours?: boolean; title: ReactNode; children?: ReactNode;
}) {
  return <div className={`pdf-heading pdf-keep ${yours ? 'is-yours' : ''}`}>
    <div><h2>{title}</h2>{children}</div><Figure name={figure} size={132} />
  </div>;
}
