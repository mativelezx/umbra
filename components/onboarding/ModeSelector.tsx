'use client';

import { GenerationNotice } from '@/components/ui/GenerationNotice';
import Link from 'next/link';

import { ArrowRight } from '@phosphor-icons/react';
import { ReflectionArt } from '@/components/ui/ReflectionArt';
import { WritingRoom } from './WritingRoom';

export type OnboardingEntryMode = 'dynamic' | 'chatgpt-seed';
interface ModeSelectorProps { onPick: (mode: OnboardingEntryMode) => void; }

const paths = [
  { mode: 'dynamic', title: 'Responder preguntas', body: 'Contá una situación y comparala con otra si querés. En hasta 8 preguntas podés escribir, elegir y aclarar tu respuesta.', art: 'dialogue' },
  { mode: 'chatgpt-seed', title: 'Traer un texto de ChatGPT', body: 'Pegá y revisá tu texto. Después respondés hasta 3 preguntas. Al menos una la escribís vos.', art: 'pages' },
] as const;

export function ModeSelector({ onPick }: ModeSelectorProps) {
  return <WritingRoom name="Escritura" art="libro" className="entry-choices">
    <header>
      <h1>¿Cómo querés empezar?</h1>
      <p>Elegí una situación que recuerdes bien. Nos interesa qué pasó y cómo reaccionaste. Podés cambiar de idea y explicar por qué.</p>
    </header>
    {process.env.NEXT_PUBLIC_DEMO_MODE === 'true' && <p className="studio-note">Ejemplo local con preguntas y datos ficticios. Tus respuestas no generan un análisis real.</p>}
    <GenerationNotice offerQuestionnaire>La IA está en pausa. Los dos recorridos de escritura necesitan ese servicio para revisar tus respuestas.</GenerationNotice>
    <div className="mode-list">
      {paths.map(({ mode, title, body, art }) => <button key={mode} type="button" onClick={() => onPick(mode)} className="mode-choice">
        <ReflectionArt variant={art} />
        <span><strong>{title}</strong><span>{body}</span></span>
        <span aria-hidden="true"><ArrowRight size={18} /></span>
      </button>)}
    </div>
    <p className="studio-note">Después podés sumar un cuestionario opcional. El chat puede retomar tu entrevista y mostrarte qué usó. Podés apagar el contexto o descartar una propuesta. La IA puede equivocarse. Umbra no ofrece terapia ni diagnóstico.</p>
    <Link className="inline-flex min-h-11 items-center gap-2 text-sm underline underline-offset-4" href="/recorrido">Ver un ejemplo sin ingresar datos <ArrowRight size={16} aria-hidden="true" /></Link>
  </WritingRoom>;
}
