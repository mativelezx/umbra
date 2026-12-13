import { activeReflection } from '@/lib/profile/context';
import { ARCHETYPE_INFO } from '@/types';
import { InteriorPrint } from '@/components/portrait/InteriorPrint';
import { BIG_FIVE_LABELS } from '@/lib/dimensions/labels';
import type { BigFive } from '@/types';
import type { ChatShellProfile } from './ChatShell';
import {
  quantitativeDimensions,
  RIDGE_V1_STATUS,
} from '@/lib/profile/dimension-display';

interface ContextualGreetingProps {
  profile: ChatShellProfile;
}

/**
 * Contextual greeting grounded in the user's experimental reading.
 * Uses plain-spanish labels only — no Ni/Ti/etc jargon.
 */
export function ContextualGreeting({ profile }: ContextualGreetingProps) {
  const archName = ARCHETYPE_INFO[profile.archetype].name;
  const firstName = profile.firstName ?? null;

  if (profile.context) {
    const idea = activeReflection(profile.context);
    const greeting = firstName ? `Hola, ${firstName}` : 'Hola';
    const description = idea?.kind === 'observation' ? 'Elegiste observar una situación. Podemos pensar qué detalle mirar la próxima vez.'
      : idea ? 'Esta pregunta salió de tu entrevista. Podés revisar las respuestas que la motivaron en «Qué usa el chat».'
        : profile.context.reflection?.review === 'known' ? 'Esa idea ya la tenías en cuenta. Podemos buscar cuándo deja de encajar.'
          : profile.context.interview === 'dismissed' ? 'Tu entrevista quedó fuera del chat. Podemos empezar por lo que te pasa hoy.'
            : 'Podés traer una situación concreta. Cuando use una respuesta de tu perfil, vas a poder ver de dónde salió.';
    return <div className="chat-welcome">
      <InteriorPrint subject="swallows" className="chat-vignette" />
      <p>{greeting}</p>
      <h2>{idea?.question ?? '¿Sobre qué querés pensar hoy?'}</h2>
      <p>{description}</p>
    </div>;
  }
  const measured = quantitativeDimensions(profile.perDimensionStatus ?? RIDGE_V1_STATUS);
  const topBf = (
    Object.entries(profile.bigFive ?? {}) as Array<[keyof BigFive, number]>
  )
    .filter(([k]) => measured.includes(k))
    .map(([k, v]) => ({ k, v, delta: Math.abs(v - 50) }))
    .sort((a, b) => b.delta - a.delta)[0] ?? null;
  const topBfLabel = topBf ? BIG_FIVE_LABELS[topBf.k] : null;
  const isHigh = topBf ? topBf.v >= 50 : false;

  return (
    <div className="chat-welcome">
      <InteriorPrint subject="swallows" className="chat-vignette" />
      <p className="font-body text-sm normal-case tracking-normal text-text-3">
        {firstName ? `Hola, ${firstName}` : 'Hola'}
      </p>
      <h2 className="mt-3 text-balance font-heading font-semibold text-2xl not-italic text-text-1 md:text-3xl">
        ¿Sobre qué querés pensar hoy?
      </h2>
      <p className="mt-3 max-w-xl text-pretty font-body text-sm leading-relaxed text-text-2 md:text-base">
        En tu lectura aparece {archName.toLowerCase()}. Es una interpretación de IA para explorar.
        Podés contar qué te representa o en qué no coincidís.{' '}
        {topBf && topBfLabel ? (
          <>
            La estimación experimental de Big Five incluye{' '}
            <span className="text-violet-200">{topBfLabel.label.toLowerCase()}</span>
            . Un ejemplo para contrastar con tu experiencia: «{isHigh ? topBfLabel.highExample : topBfLabel.lowExample}»{' '}
          </>
        ) : null}
      </p>
    </div>
  );
}
