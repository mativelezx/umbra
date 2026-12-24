'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { CirclesFour } from '@phosphor-icons/react';

/** Opens this same screen beside the panel that names who does each job:
 * code, database, Claude or the experimental model. Inside that view there
 * is nothing to open, so the link goes away. */
export function InsideLink() {
  const path = usePathname();
  const [framed, setFramed] = useState<boolean | null>(null);
  useEffect(() => setFramed(window.self !== window.top), []);
  if (framed) return null;
  return <a href={`/por-dentro?ver=${path}`} aria-label="Ver quién hace cada trabajo" title="Ver quién hace cada trabajo"
    className="workspace-account workspace-inside"><CirclesFour size={19} aria-hidden="true" /></a>;
}
