'use client';

import { InteriorPrint } from '@/components/portrait/InteriorPrint';
import { useViewPreference } from '@/components/layout/WorkspaceViews';

const sections = [
  ['eye', 'Ver mi cuestionario'],
  ['book', 'Ir a mi lectura'],
  ['moth', 'Ver otras miradas'],
  ['portrait', 'Ir a mi entrevista'],
] as const;
const chapters = ['book', 'bridge', 'key', 'bloom', 'path'] as const;

/** Local illustration playback only. Never starts a reading or changes account data. */
export function ReflectionScene({ active = 0, onRead }: { active?: number; onRead?: () => void }) {
  const [chapter] = useViewPreference('chapter', 0);
  const [continuous] = useViewPreference('continuous', false);
  const [art, label] = sections[active] ?? sections[0];
  const reading = active === 1 && !continuous;
  return <InteriorPrint className="reflection-scene"
    subject={reading ? chapters[chapter] ?? 'book' : art}
    phase={reading ? chapter + 1 : active}
    action={{ label, onClick: () => onRead?.() }} />;
}
