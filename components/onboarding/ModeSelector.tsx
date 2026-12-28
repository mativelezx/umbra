'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowRight, ArrowUpRight } from '@phosphor-icons/react';
import { GenerationNotice } from '@/components/ui/GenerationNotice';
import { LampDisc } from '@/components/ui/Lamp';
import { PortraitFrame } from '@/components/portrait/PortraitFrame';
import type { FigureName } from '@/types';
import { WritingSources } from './WritingSources';
import styles from './Onboarding.module.css';

export type OnboardingEntryMode = 'dynamic' | 'chatgpt-seed';
interface ModeSelectorProps {
  onPick: (mode: OnboardingEntryMode) => void;
  hasResumableSession?: boolean;
  onResume?: () => void;
}

const paths = [
  { mode: 'dynamic', title: 'Responder preguntas', body: 'Ocho temas, desde lo que te importa hasta cómo decidís. Elegís, ordenás o escribís.', figure: 'history' },
  { mode: 'chatgpt-seed', title: 'Traer un texto de ChatGPT', body: 'Lo revisás y después respondés tres preguntas para corregirlo.', figure: 'reading' },
] as const;

export function ModeSelector({ onPick, hasResumableSession = false, onResume }: ModeSelectorProps) {
  const demo = process.env.NEXT_PUBLIC_DEMO_MODE === 'true';
  const [figure, setFigure] = useState<FigureName>('history');
  return <PortraitFrame label="Entrevista" figure={figure} title={<>Todavía no sabemos <b>nada de vos.</b></>}
    info={<WritingSources demo={demo} portrait />}
    foot={<>
      <span>{demo ? 'Ejemplo local. Tus respuestas no se envían.' : 'La IA puede equivocarse. No es terapia ni diagnóstico.'}</span>
      <Link href="/recorrido" prefetch={false}>Practicar sin guardar <ArrowUpRight size={16} aria-hidden="true" /></Link>
    </>}>
    <h2 className={`voice ${styles.title}`}>¿Cómo querés <b>empezar?</b></h2>
    <p className={styles.lead}>Podés partir de cero o revisar algo que ya tenés escrito.</p>
    <GenerationNotice offerQuestionnaire>La IA está en pausa. Los dos caminos la necesitan para revisar tus respuestas.</GenerationNotice>
    {hasResumableSession && onResume && (
      <div className="notice" role="status">
        <div>
          <p><strong>Tenés una entrevista en curso.</strong> Tus respuestas anteriores siguen guardadas.</p>
          <div className="acts">
            <button type="button" className="act" onClick={onResume}>
              Continuar donde quedaste <ArrowRight size={20} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    )}
    <div className={`picks ${styles.paths}`}>
      {paths.map(({ mode, title, body, figure: scene }) => <button key={mode} type="button" className="pick" onClick={() => onPick(mode)}
        onPointerEnter={() => setFigure(scene)} onFocus={() => setFigure(scene)}>
        <LampDisc figure={scene} />
        <span><strong>{title}</strong>{body}</span>
        <ArrowRight size={22} aria-hidden="true" />
      </button>)}
    </div>
    <p className={styles.after}>Después podés sumar un cuestionario de 30 frases. En el chat elegís cuándo se usa lo que contaste.</p>
  </PortraitFrame>;
}
