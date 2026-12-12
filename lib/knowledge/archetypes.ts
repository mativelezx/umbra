// ═══════════════════════════════════════════════════════════════
// Arquetipos — Pearson applied system
// ═══════════════════════════════════════════════════════════════
// Source: Pearson, C. S. (1986) The Hero Within + (1991) Awakening
// the Heroes Within. Pearson's "applied archetypes" (not Jung's
// structural archetypes). See ADR-007 for the rationale.
// ═══════════════════════════════════════════════════════════════

import { buildKnowledgeBlock } from './build-block';

export interface ArchetypeDefinition {
  key: 'hero' | 'sage' | 'explorer' | 'creator' | 'caregiver' | 'rebel';
  name: string;
  nameEs: string;
  source: string;
  definition: string;
  coreMotivation: string;
  coreFear: string;
  icon: string;
}

/**
 * @source Pearson (1991) Awakening the Heroes Within
 * @reference ISBN 978-0062506788
 * @verbatim false
 */
const hero: ArchetypeDefinition = {
  key: 'hero',
  name: 'The Hero',
  nameEs: 'El Héroe',
  source: 'Pearson (1991) Awakening the Heroes Within',
  definition:
    'El Héroe se define por enfrentar desafíos, probar su valor a través de la acción, y proteger a otros. Su identidad se forja en la lucha contra lo que considera injusto o peligroso.',
  coreMotivation:
    'Probar su valor a través del desafío. Lograr dominio. Defender lo que cree justo. Dejar una marca.',
  coreFear:
    'Ser débil, cobarde, o insignificante. Fallar en el momento de la prueba. Pasar desapercibido.',
  icon: 'ShieldStar',
};

/**
 * @source Pearson (1991) Awakening the Heroes Within
 * @reference ISBN 978-0062506788
 * @verbatim false
 */
const sage: ArchetypeDefinition = {
  key: 'sage',
  name: 'The Sage',
  nameEs: 'El Sabio',
  source: 'Pearson (1991) Awakening the Heroes Within',
  definition:
    'El Sabio busca la verdad, el conocimiento, y la comprensión profunda. Se orienta por la pregunta y desconfía de las respuestas simples. Su herramienta es el análisis.',
  coreMotivation:
    'Entender. Ver claro. Encontrar la verdad debajo de las apariencias. Enseñar a otros a ver.',
  coreFear: 'Ser engañado. Tener certezas falsas. Pasar la vida creyendo una mentira.',
  icon: 'Brain',
};

/**
 * @source Pearson (1991) Awakening the Heroes Within
 * @reference ISBN 978-0062506788
 * @verbatim false
 */
const explorer: ArchetypeDefinition = {
  key: 'explorer',
  name: 'The Explorer',
  nameEs: 'El Explorador',
  source: 'Pearson (1991) Awakening the Heroes Within',
  definition:
    'El Explorador se define por la necesidad de descubrir, de ir más allá de los límites conocidos, de encontrar un lugar propio en el mundo. Su impulso es la libertad.',
  coreMotivation:
    'Descubrir. Encontrar lo auténticamente propio. Ir más allá de lo familiar. Ser libre.',
  coreFear: 'Quedar atrapado. Conformismo. Perder la curiosidad. Dejar de crecer.',
  icon: 'Compass',
};

/**
 * @source Pearson (1991) Awakening the Heroes Within
 * @reference ISBN 978-0062506788
 * @verbatim false
 */
const creator: ArchetypeDefinition = {
  key: 'creator',
  name: 'The Creator',
  nameEs: 'El Creador',
  source: 'Pearson (1991) Awakening the Heroes Within',
  definition:
    'El Creador necesita dar forma a lo que imagina, transformar ideas en realidad. Su identidad se construye haciendo aparecer lo que no existía.',
  coreMotivation:
    'Crear algo con significado. Traer al mundo lo que visualizaron. Dejar una obra detrás.',
  coreFear: 'Mediocridad. Falta de visión. Que su expresión no sea vista o comprendida.',
  icon: 'Sparkle',
};

/**
 * @source Pearson (1991) Awakening the Heroes Within
 * @reference ISBN 978-0062506788
 * @verbatim false
 */
const caregiver: ArchetypeDefinition = {
  key: 'caregiver',
  name: 'The Caregiver',
  nameEs: 'El Cuidador',
  source: 'Pearson (1991) Awakening the Heroes Within',
  definition:
    'El Cuidador encuentra propósito en el servicio, la protección, y el cuidado de otros. Su identidad se forja en ser quien está cuando otros necesitan.',
  coreMotivation:
    'Cuidar. Proteger. Ser necesario. Aliviar el sufrimiento. Que los demás estén bien.',
  coreFear: 'Egoísmo. Negligencia. Ser incapaz de ayudar. Perder a quien cuida.',
  icon: 'Heart',
};

/**
 * @source Pearson (1991) Awakening the Heroes Within
 * @reference ISBN 978-0062506788
 * @verbatim false
 */
const rebel: ArchetypeDefinition = {
  key: 'rebel',
  name: 'The Rebel',
  nameEs: 'El Rebelde',
  source: 'Pearson (1991) Awakening the Heroes Within',
  definition:
    'El Rebelde desafía el status quo y busca transformar lo que considera injusto o caduco. Su fuerza es la claridad para ver lo que no funciona y la voluntad de romperlo.',
  coreMotivation:
    'Transformar lo corrupto. Liberar lo reprimido. Derribar lo injusto. Reinventar.',
  coreFear: 'Ser cómplice del sistema. Perder su autenticidad. Conformismo. Pérdida de poder.',
  icon: 'Lightning',
};

export const ARCHETYPES: readonly ArchetypeDefinition[] = [
  hero,
  sage,
  explorer,
  creator,
  caregiver,
  rebel,
] as const;

export function buildArchetypesBlock(): string {
  return buildKnowledgeBlock({
    items: ARCHETYPES,
    render: (a) =>
      `## ${a.nameEs} (${a.key})\nImagen adaptada por Umbra a partir del trabajo de Carol Pearson. ${a.definition}\nTema posible de la historia: ${a.coreMotivation}`,
  });
}
