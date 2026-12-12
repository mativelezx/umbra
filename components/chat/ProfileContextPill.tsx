import { BookOpen } from '@phosphor-icons/react';
import { ARCHETYPE_INFO } from '@/types';
import type { ChatShellProfile } from './ChatShell';

export function ProfileContextPill({ profile }: { profile: ChatShellProfile }) {
  const image = ARCHETYPE_INFO[profile.archetype]?.name;
  if (!image) return null;
  return <p className="mb-4 flex flex-wrap items-center gap-2 text-sm text-text-2">
    <BookOpen size={17} aria-hidden="true" />
    <span>«{image}» es una metáfora que propuso la IA. Podés cuestionarla.</span>
  </p>;
}
