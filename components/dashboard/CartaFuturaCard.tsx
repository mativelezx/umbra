'use client';

import { useId, useRef } from 'react';
import { EnvelopeOpen, X } from '@phosphor-icons/react';
import { LampDisc } from '@/components/ui/Lamp';
import { formatDateEs } from '@/lib/utils';
import styles from './Letter.module.css';

interface CartaFuturaCardProps {
  example?: boolean;
  letter: { id: string; content: string; unlock_at: string; written_at: string };
}

const day = 24 * 60 * 60 * 1000;

/** The person wrote it, so the card is black and the letter is sharp. While it
 * is closed the drawing stays soft: they decided not to read it yet. */
export function CartaFuturaCard({ letter, example = false }: CartaFuturaCardProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const unlockDate = new Date(letter.unlock_at);
  const open = !example && unlockDate <= new Date();
  const days = Math.ceil((unlockDate.getTime() - Date.now()) / day);

  return <section className={styles.card} data-tone={example ? 'white' : 'black'}>
    <LampDisc figure="sending" soft={!example && !open} className={styles.figure} />
    <div>
      {example ? <>
        <h2>Ejemplo de carta al futuro</h2>
        <p>Una nota para volver a leer más adelante. En este ejemplo no se guardó una carta tuya ni se programó una apertura.</p>
      </> : open ? <>
        <h2>Tu carta <b>ya se puede abrir.</b></h2>
        <p>La escribiste el {formatDateEs(letter.written_at)}.</p>
        <div className="acts"><button type="button" className="act" onClick={() => dialog.current?.showModal()}><EnvelopeOpen size={20} aria-hidden="true" /> Leer mi carta</button></div>
      </> : <>
        <h2>Tu carta <b>se abre el {formatDateEs(unlockDate)}.</b></h2>
        <p>{days === 1 ? 'Falta 1 día.' : `Faltan ${days} días.`} Hasta entonces queda cerrada.</p>
      </>}
    </div>
    {open && <dialog ref={dialog} className="window" aria-labelledby={title}>
      <header>
        <h2 id={title}>Tu carta del {formatDateEs(letter.written_at)}</h2>
        <button type="button" aria-label="Cerrar" onClick={() => dialog.current?.close()}><X size={20} aria-hidden="true" /></button>
      </header>
      <div className={styles.sheet} data-tone="black">{letter.content.split('\n\n').map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div>
      <p className={styles.after}>¿Qué sigue igual desde que la escribiste? ¿Qué cambió?</p>
    </dialog>}
  </section>;
}
