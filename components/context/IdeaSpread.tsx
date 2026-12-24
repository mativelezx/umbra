'use client';

import { useId, type ReactNode } from 'react';
import { ArrowsSplit } from '@phosphor-icons/react';
import type { PersonalContext, ReflectionReview } from '@/types';
import { Idea, IdeaOutside, ideaOrigin } from './Idea';
import { Spread } from './Spread';
import styles from './Idea.module.css';

/** The page reads left to right: what the person said, in black, and the
 * question that comes out of it, on paper. Nothing has to be opened to see
 * where the idea came from. */
export function IdeaSpread({ context, busy, children, ...idea }: {
  context: PersonalContext;
  onReview: (value: ReflectionReview) => void;
  busy?: boolean;
  error?: string;
  children?: ReactNode;
}) {
  const heading = useId();
  if (!context.reflection) return null;
  if (context.reflection.review === 'dismissed') return <section className={styles.outside} aria-labelledby={heading} aria-busy={busy}>
    <IdeaOutside id={heading} busy={busy} {...idea} />
  </section>;
  const { sources, how } = ideaOrigin(context);
  return <Spread title={<>Lo que <b>dijiste</b></>} sources={sources} label="Respuestas usadas en esta idea" className={styles.idea}
    note={<><ArrowsSplit size={20} aria-hidden="true" /> {how}</>} aria-labelledby={heading} aria-busy={busy}>
    <Idea context={context} id={heading} busy={busy} {...idea}>{children}</Idea>
  </Spread>;
}
