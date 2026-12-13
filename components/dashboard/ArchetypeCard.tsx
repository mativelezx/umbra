import type { Archetype } from '@/types';
import { ARCHETYPE_INFO } from '@/types';
import { ArchetypePrint } from './ArchetypePrint';
import styles from './DashboardExperience.module.css';

interface ArchetypeCardProps {
  archetype: Archetype;
  secondary?: string;
  example?: boolean;
  confidence?: number | null;
  turnsCount?: number | null;
}

export function ArchetypeCard({ archetype, secondary, turnsCount, example }: ArchetypeCardProps) {
  const info = ARCHETYPE_INFO[archetype];
  return (
    <section className={styles.symbol}>
      <ArchetypePrint archetype={archetype} />
      <div>
        <h3>{info.name}</h3>
        <p>{info.description}</p>
        {secondary && <p>También aparece {secondary}.</p>}
      </div>
      <p>{example ? 'Esta figura se eligió para el ejemplo.' : 'Es una interpretación de IA, no un diagnóstico.'} Umbra adapta seis figuras de la obra de Carol Pearson. Podés no reconocerte en ninguna.
        {typeof turnsCount === 'number' && turnsCount > 0 && <> A partir de {turnsCount} respuestas.</>}
      </p>
    </section>
  );
}
