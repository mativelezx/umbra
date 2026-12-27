'use client';

import { GenerationNotice } from '@/components/ui/GenerationNotice';

import { useState, useCallback } from 'react';
import type { describeSources } from '@/lib/onboarding/sources';
import { ArrowClockwise, ArrowRight } from '@phosphor-icons/react';
import { LampDisc } from '@/components/ui/Lamp';
import { StepDetails } from '@/components/ui/StepDetails';
import { quotaResetPhrase } from '@/lib/chat/quota';
import { SectionedNarrative } from './SectionedNarrative';

interface NarrativeSectionProps {
  profileId: string;
  initialContent?: string | null;
  sources?: ReturnType<typeof describeSources>;
  hasReport?: boolean;
}

export function NarrativeSection({ profileId, initialContent, sources, hasReport }: NarrativeSectionProps) {
  const [content, setContent] = useState<string>(initialContent ?? '');
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isDemo = profileId.startsWith('demo-');
  const [draft, setDraft] = useState('');

  const generate = useCallback(
    async (regenerate: boolean) => {
      if (profileId.startsWith('demo-')) return;
      setStreaming(true);
      setError(null);
      setDraft('');
      try {
        const res = await fetch('/api/narrative', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ profileId, regenerate }),
        });
        if (!res.ok || !res.body) {
          throw new Error(res.status === 429 ? 'rate_limited' : 'narrative_failed');
        }
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buf = '';
        let nextContent = '';
        let completed = false;
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buf += decoder.decode(value, { stream: true });
          const lines = buf.split('\n\n');
          buf = lines.pop() ?? '';
          for (const line of lines) {
            if (!line.startsWith('data: ')) continue;
            let event;
            try { event = JSON.parse(line.slice(6)); } catch { continue; }
            if (event.type === 'error') throw new Error('narrative_failed');
            if (event.type === 'done') completed = true;
            if (event.type === 'text' && typeof event.chunk === 'string') {
              nextContent += event.chunk;
              setDraft(nextContent);
            }
          }
        }
        if (!completed || !nextContent.trim()) throw new Error('narrative_incomplete');
        setContent(nextContent);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'unknown');
      } finally {
        setStreaming(false);
        setDraft('');
      }
    },
    [profileId],
  );

  return (
    <section className="narrative-surface" aria-label="Tu lectura">
      <header className="reading-head">
        <h2 className="voice">Así te lee la IA</h2>
        <p>{isDemo ? 'Ejemplo de lectura. No se genera ni se guarda al abrirlo.' : 'Es una propuesta y puede equivocarse. Quedate con lo que te sirva.'}</p>
      </header>
      {!isDemo && <div className="reading-basis"><StepDetails step="reading"><details>
        <summary>De dónde sale la lectura</summary>
        {sources && (sources.written + sources.selected > 0) && <dl className="reading-counts">
          <div><dt>Respuestas libres</dt><dd>{sources.written}</dd></div>
          <div><dt>Preguntas con opciones elegidas</dt><dd>{sources.selected}</dd></div>
          <div><dt>Aclaraciones sobre esas elecciones</dt><dd>{sources.notes}</dd></div>
        </dl>}
        {sources?.imported && <p>También compartiste un texto de ChatGPT. Se identifica como un texto de otra IA.</p>}
        {Boolean(sources?.unknown) && <p>Hay textos anteriores en los que no se puede distinguir una elección de una respuesta libre.</p>}
        <p>{hasReport ? 'También están disponibles los cinco promedios de tu cuestionario. Los calculamos con tus 30 respuestas.' : 'No hay un cuestionario completo. La IA no puede asignarte sus cinco promedios.'}</p>
        <p>Si un texto es largo, Claude, de Anthropic, puede recibir solo fragmentos. La IA puede pasar por alto un matiz o sugerir algo que no encaje con vos.</p>
        <p>Estas son las fuentes disponibles. No podemos saber qué parte influyó en cada frase. Para contrastar una idea, pensá en una ocasión en la que actuaste distinto.</p>
      </details></StepDetails></div>}
      {!isDemo && !content && !streaming && !error && <div className="reading-start">
        <h3 className="voice">Tu historia, <b>en cinco capítulos</b></h3>
        <p>La IA propone una interpretación de lo que contaste. La podés leer de a un capítulo o de corrido, y queda guardada en tu cuenta.</p>
        <GenerationNotice>El servicio de IA está en pausa. Podés revisar tu cuestionario y volver más tarde para generar una lectura.</GenerationNotice>
        <button type="button" className="act" onClick={() => generate(false)}>Generar mi lectura <ArrowRight size={19} aria-hidden="true" /></button>
      </div>}
      {streaming && <p role="status" className="reading-wait">{!content && <LampDisc figure="reading" />}Preparando una nueva lectura…</p>}

      {error && (
        <p role="alert" className="reading-alert">
          {error === 'rate_limited' ? `Llegaste al límite de uso de hoy. Se renueva ${quotaResetPhrase()}. ` : 'No pudimos completar la lectura. '}
          {content ? 'Conservamos tu texto anterior. ' : ''}{error !== 'rate_limited' && 'Podés reintentar.'}
        </p>
      )}

      {(content || draft) && <SectionedNarrative content={content || draft} streaming={streaming} />}
      <div className="reading-refresh">
        {!isDemo && !streaming && (content || error) && (
          <button
            onClick={() => generate(Boolean(content))}
          >
            <ArrowClockwise size={17} aria-hidden="true" />
            {error ? 'Reintentar' : 'Volver a generar'}
          </button>
        )}
      </div>
    </section>
  );
}
