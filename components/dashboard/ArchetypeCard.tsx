import { ARCHETYPE_INFO } from '@/lib/dimensions/labels';
import type { Archetype } from '@/types';
import { ArchetypePrint } from './ArchetypePrint';
import styles from './Profile.module.css';

interface ArchetypeCardProps {
  archetype: Archetype;
  secondary?: string;
  example?: boolean;
  confidence?: number | null;
  turnsCount?: number | null;
}

/** The softest picture of the profile: a figure somebody imagined, offered as
 * a way of looking and never as a result. */
export function ArchetypeCard({ archetype, secondary, turnsCount, example }: ArchetypeCardProps) {
  const info = ARCHETYPE_INFO[archetype];
  return (
    <section className={styles.symbol} aria-label="Una figura para pensar">
      <ArchetypePrint archetype={archetype} />
      <div>
        <p>Una figura para pensar</p>
        <h2>{info.name}</h2>
        <p>{info.description}{secondary && <> Segunda figura: {secondary}.</>}</p>
        <p>{example ? 'Esta figura se eligió para el ejemplo.' : 'Es una interpretación de la IA, no un diagnóstico.'} Umbra adapta seis figuras de Carol Pearson. Podés no reconocerte en ninguna.
          {typeof turnsCount === 'number' && turnsCount > 0 && <> A partir de {turnsCount} respuestas.</>}
        </p>
      </div>
    </section>
  );
}
