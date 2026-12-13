'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowRight, ArrowUpRight } from '@phosphor-icons/react';
import { GenerationNotice } from '@/components/ui/GenerationNotice';
import { PortraitFrame } from '@/components/portrait/PortraitFrame';
import { Plate } from '@/components/portrait/Plate';
import styles from '@/components/portrait/Portrait.module.css';
import { WritingSources } from './WritingSources';

export type OnboardingEntryMode = 'dynamic' | 'chatgpt-seed';
interface ModeSelectorProps { onPick: (mode: OnboardingEntryMode) => void; }

const paths = [
  { mode: 'dynamic', title: 'Responder preguntas', body: 'Ocho temas, desde lo que te importa hasta cómo decidís. Podés elegir, ordenar y escribir.', art: 0 },
  { mode: 'chatgpt-seed', title: 'Traer un texto de ChatGPT', body: 'Revisá el texto y completá tres preguntas con lo que falta o querés corregir.', art: 2 },
] as const;

export function ModeSelector({ onPick }: ModeSelectorProps) {
  const demo = process.env.NEXT_PUBLIC_DEMO_MODE === 'true';
  const [art, setArt] = useState(0);
  return <PortraitFrame index={-1} illustration={art} label="Entrevista" status={demo ? 'Ejemplo local' : 'Con cuenta'}
    info={<WritingSources demo={demo} portrait />}
    extra={<span>{demo ? 'Los datos del perfil son ficticios. Tus respuestas no se envían.' : 'La IA puede equivocarse. Umbra no ofrece terapia ni diagnóstico.'}</span>}
    support={<Link href="/recorrido" prefetch={false}>Probar sin cuenta <ArrowUpRight size={17} /></Link>}>
    <h2 className={styles.heading}>¿Cómo querés empezar?</h2>
    <p className={styles.guide}>Podés partir de cero o revisar algo que ya tenés escrito.</p>
    <GenerationNotice offerQuestionnaire>La IA está en pausa. Los dos recorridos con cuenta necesitan ese servicio para revisar tus respuestas.</GenerationNotice>
    <div className={styles.entry}>
      {paths.map(({ mode, title, body, art: plate }) => <button key={mode} type="button" onClick={() => onPick(mode)}
        onPointerEnter={() => setArt(plate)} onFocus={() => setArt(plate)}>
        <Plate number={plate} />
        <span><strong>{title}</strong>{body}</span>
        <ArrowRight size={20} aria-hidden="true" />
      </button>)}
    </div>
    <p className={styles.hint}>Después podés sumar el cuestionario de 30 frases. En el chat elegís cuándo usar tu perfil y podés ver qué respuestas tomó en cuenta.</p>
  </PortraitFrame>;
}
