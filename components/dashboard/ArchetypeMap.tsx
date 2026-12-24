'use client';

import { useState, useEffect, useId, useRef } from 'react';
import { X } from '@phosphor-icons/react';
import { ArchetypePrint } from './ArchetypePrint';
import styles from './Profile.module.css';
import { ARCHETYPE_INFO } from '@/types';
import type { Archetype } from '@/types';
import { ARCHETYPE_COMPARE } from '@/lib/dimensions/archetype-compare';


interface ArchetypeMapProps {
  userArchetype: Archetype;
}

const ARCHETYPE_ORDER: Archetype[] = [
  'hero',
  'sage',
  'explorer',
  'creator',
  'caregiver',
  'rebel',
];

/* Each print is a metaphor. The drawer compares characters, not people. */
export function ArchetypeMap({ userArchetype }: ArchetypeMapProps) {
  const [selected, setSelected] = useState<Archetype | null>(null);

  return (
    <section className={styles.figures}>
      <p>Son personajes, no tipos de persona. Tocá uno para leer en qué se diferencia del tuyo.</p>
      <div>
        {ARCHETYPE_ORDER.map((key) => (
          <ArchetypeTile
            key={key}
            archetype={key}
            isUser={key === userArchetype}
            onClick={() => setSelected(key)}
          />
        ))}
      </div>

      {selected && (
        <CompareDrawer
          userArchetype={userArchetype}
          otherArchetype={selected}
          onClose={() => setSelected(null)}
        />
      )}
    </section>
  );
}

interface ArchetypeTileProps {
  archetype: Archetype;
  isUser: boolean;
  onClick: () => void;
}

function ArchetypeTile({ archetype, isUser, onClick }: ArchetypeTileProps) {
  const info = ARCHETYPE_INFO[archetype];
  const compare = ARCHETYPE_COMPARE[archetype];

  return (
    <button
      type="button"
      onClick={onClick}
      className={styles.figureChoice}
      data-current={isUser || undefined}
    >
      <ArchetypePrint archetype={archetype} />
      <span><b>{info.name}</b>{compare.motto}{isUser && <em>En tu lectura</em>}</span>
    </button>
  );
}

interface CompareDrawerProps {
  userArchetype: Archetype;
  otherArchetype: Archetype;
  onClose: () => void;
}

function CompareDrawer({
  userArchetype,
  otherArchetype,
  onClose,
}: CompareDrawerProps) {
  const userInfo = ARCHETYPE_INFO[userArchetype];
  const otherInfo = ARCHETYPE_INFO[otherArchetype];
  const otherCompare = ARCHETYPE_COMPARE[otherArchetype];
  const isSelf = userArchetype === otherArchetype;
  const vsYou = otherCompare.comparisonTo[userArchetype];
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    // Native modal top layer provides focus containment and makes the
    // background inert. Explicit focus keeps the opening action predictable.
    dialog?.showModal();
    closeRef.current?.focus();
    return () => {
      dialog?.close();
      trigger?.focus();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="window"
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <header>
        <h2 id={titleId}>{otherInfo.name}</h2>
        <button ref={closeRef} type="button" onClick={onClose} aria-label="Cerrar comparación"><X size={20} /></button>
      </header>
      <div className={styles.compare}>
        <p>{isSelf ? 'La figura de tu lectura' : `${userInfo.name} y ${otherInfo.name}`}</p>
        <blockquote>{otherCompare.motto}</blockquote>
        <dl>
          <div><dt>Qué lo mueve</dt><dd>{otherCompare.drivenBy}</dd></div>
          <div><dt>En el día a día</dt><dd>{otherCompare.everyday}</dd></div>
          <div><dt>Su mayor fuerza</dt><dd>{otherCompare.strength}</dd></div>
          <div><dt>Su sombra</dt><dd>{otherCompare.shadow}</dd></div>
          <div><dt>{isSelf ? 'En esta lectura' : `Frente a ${userInfo.name}`}</dt><dd>{vsYou}</dd></div>
        </dl>
      </div>
    </dialog>
  );
}
