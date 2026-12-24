'use client';

import { useId } from 'react';
import { WorkspaceLink as Link } from '@/components/layout/WorkspaceLink';
import { Compass, Handshake, ListChecks, UsersThree, Waves } from '@phosphor-icons/react';
import { aspectFigures } from '@/components/assessment/aspect-figures';
import { LampDisc } from '@/components/ui/Lamp';
import type { BigFive } from '@/types';
import { BIG_FIVE_LABELS } from '@/lib/dimensions/labels';
import {
  BIG_FIVE_KEYS,
  type PerDimensionStatus,
} from '@/lib/profile/dimension-display';
import styles from './Profile.module.css';

interface BigFiveDimensionsProps {
  bigFive: BigFive;
  status: PerDimensionStatus;
  hasSelfReport?: boolean;
}

const DIMENSION_GUIDE = {
  openness: { icon: Compass, description: 'La disposición a explorar ideas, experiencias y formas nuevas de ver las cosas.' },
  conscientiousness: { icon: ListChecks, description: 'La forma de organizar tareas, sostener compromisos y dar continuidad a lo que empezás.' },
  extraversion: { icon: UsersThree, description: 'La tendencia a buscar interacción social, actividad y estímulos del entorno.' },
  agreeableness: { icon: Handshake, description: 'La disposición a cooperar, considerar a otras personas y cuidar los vínculos.' },
  neuroticism: { icon: Waves, description: 'La tendencia a experimentar emociones intensas ante la tensión y la incertidumbre.' },
} as const;

/**
 * Componente cuantitativo del tablero (HU-06 / ADR-027):
 * muestra una estimación experimental ÚNICAMENTE para las dimensiones cuyo
 * estado de confianza lo respalda (`ok`). Agrupa las restantes por motivo,
 * sin cifras ni cinco tarjetas vacías que parezcan errores del usuario.
 */
export function BigFiveDimensions({ bigFive, status, hasSelfReport = false }: BigFiveDimensionsProps) {
  const id = useId();
  const reportable = BIG_FIVE_KEYS.filter(key => status[key] === 'ok');
  const uncertain = BIG_FIVE_KEYS.filter(key => status[key] === 'low_confidence');
  const unavailable = BIG_FIVE_KEYS.filter(key => status[key] === 'not_applicable');
  return (
    <section className={styles.measurement} aria-label="Sobre el análisis de texto">
      <div className={styles.unsaid} aria-hidden="true">{[...uncertain, ...unavailable].map(key =>
        <span key={key}><LampDisc figure={aspectFigures[key]} />{BIG_FIVE_LABELS[key].label}</span>)}</div>
      {!reportable.length && <p className={styles.unsaidWhy}>Están borrosos a propósito.</p>}
      <h3>{reportable.length ? <>El análisis de texto, <b>por separado.</b></> : <>Lee lo que escribís. <b>Todavía no alcanza para darte un número.</b></>}</h3>
      <p>Pensá en «esta semana preferí estar a solas». Quizás necesitabas descansar. Quizás solés elegir momentos de soledad. Una misma frase admite varias explicaciones.</p>
      {uncertain.length > 0 && <p>En las pruebas, el modelo no mostró precisión suficiente en {uncertain.map(key => BIG_FIVE_LABELS[key].label).join(', ')}. Por eso no ves {reportable.length ? 'esas cifras' : 'cifras'}. Es un límite del modelo: no respondiste mal ni tenés un resultado bajo.</p>}
      {unavailable.length > 0 && <p>No pudieron evaluarse: {unavailable.map(key => BIG_FIVE_LABELS[key].label).join(', ')}. No hay un valor para mostrar.</p>}
      {reportable.length > 0 && <p>Solo aparecen los aspectos que cumplen los criterios de evaluación del modelo. Son estimaciones experimentales de 0 a 100, no porcentajes de tu personalidad ni comparaciones con otras personas.</p>}
      {reportable.length > 0 && <ul className={styles.dimensions} aria-label="Estimaciones Big Five que cumplen los criterios del modelo">
      {reportable.map((key) => {
        const label = BIG_FIVE_LABELS[key].label;
        const value = bigFive[key];
        const { icon: Icon, description } = DIMENSION_GUIDE[key];
        return (
          <li key={key} className={styles.dimension} aria-labelledby={`${id}-${key}-label`} aria-describedby={`${id}-${key}-description`}>
            <Icon size={28} aria-hidden="true" />
            <div>
              <span className={styles.dimensionLabel} id={`${id}-${key}-label`}>{label}</span>
              <p className={styles.dimensionDescription} id={`${id}-${key}-description`}>{description}</p>
            </div>
            <details className={styles.dimensionValue}>
              <summary>Ver estimación</summary>
              <span data-testid={`bf-value-${key}`}>{Math.round(value)} en la escala experimental de 0 a 100</span>
            </details>
          </li>
        );
      })}
    </ul>}
      <details className={styles.modelDisclose}>
        <summary>Cómo trabaja el modelo y qué falta comprobar</summary>
        <p>Es aprendizaje automático (ML). Un programa llamado DistilBERT representa el texto con una lista de números. Otro, llamado Ridge, aprende de ejemplos a combinar esos números para estimar cinco tendencias.</p>
        <p>Los ejemplos de entrenamiento son ensayos en inglés. Las pruebas con traducciones ayudan a comparar idiomas, pero una traducción puede conservar la forma de escribir del original. Todavía falta contrastar las estimaciones con cuestionarios de personas que escriban espontáneamente en español.</p>
        <p>El cuestionario sigue otra vía: cada respuesta suma a un promedio según una clave publicada. No mezclamos esos promedios con los del modelo ni usamos tus respuestas para entrenarlo.</p>
      </details>
      <div className={styles.instead}>
        {hasSelfReport
          ? <p>Tu cuestionario ya tiene un resultado, calculado con tus respuestas. No depende de este modelo.</p>
          : <><p>Si querés números que sí tengan respaldo, están en el cuestionario: 30 frases y una cuenta que podés revisar.</p><Link className="act" href="/assessment">Completar mi cuestionario</Link></>}
      </div>
    </section>
  );
}
