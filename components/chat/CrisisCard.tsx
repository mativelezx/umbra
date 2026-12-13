'use client';

import Link from 'next/link';
import { Phone, LinkSimple, Warning } from '@phosphor-icons/react';
import type { CrisisResource } from '@/lib/chat/crisis-resources';

interface CrisisCardProps {
  resources: CrisisResource[];
  local?: boolean;
  severity: string;
  extraMessage?: string;
  onReviewDraft?: () => void;
}

export function CrisisCard({ resources, severity, extraMessage, onReviewDraft, local }: CrisisCardProps) {
  const unavailable = severity === 'classifier_error';
  return (
    <div
      role="alert"
      className="relative rounded-lg border-2 border-accent-amber/40 bg-umbra-abyss/90 p-6 md:p-8 "
    >
      <div className="mb-6 flex items-start gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-accent-amber/15">
          <Warning size={26} weight="regular" className="text-accent-amber" />
        </div>
        <div>
          <h2 className="text-balance font-heading font-semibold text-3xl not-italic text-text-1 md:text-4xl">
            {unavailable ? 'No pudimos revisar tu mensaje' : 'Hagamos una pausa'}
          </h2>
          <p className="mt-2 max-w-xl text-pretty font-body leading-relaxed text-text-2">
            {unavailable ? 'El servicio falló. La conversación quedó en pausa y no se generó una respuesta. Podés recuperar el borrador en esta pantalla.'
              : 'La revisión automática encontró algo que podría requerir atención. Puede equivocarse. Si necesitás ayuda ahora, buscá apoyo de una persona o un servicio de asistencia.'}
          </p>
          {!unavailable && extraMessage && (
            <p className="mt-3 text-pretty font-body text-xs not-italic text-text-3">{extraMessage}</p>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <p className="font-body text-sm normal-case tracking-normal text-text-3">
          Recursos de apoyo en Argentina
        </p>
        {resources.map((r) => (
          <a
            key={`${r.type}-${r.value}`}
            href={r.type === 'phone' ? `tel:${r.value.replace(/[^0-9+]/g, '')}` : r.value}
            target={r.type === 'web' ? '_blank' : undefined}
            rel={r.type === 'web' ? 'noopener noreferrer' : undefined}
            className="group flex items-center justify-between gap-4 rounded-md border border-accent-amber/20 bg-accent-amber/5 px-4 py-3 transition-colors hover:border-accent-amber/50 hover:bg-accent-amber/10"
          >
            <div>
              <div className="font-heading text-sm text-text-1 group-hover:text-text-1">
                {r.label}
              </div>
              {r.region && (
                <div className="mt-0.5 font-body text-sm text-text-3">
                  {r.region} {r.hours && `· ${r.hours}`}
                </div>
              )}
            </div>
            <div className="flex items-center gap-2 font-body text-sm text-accent-amber">
              {r.type === 'phone' ? <Phone size={14} /> : <LinkSimple size={14} />}
              {r.value}
            </div>
          </a>
        ))}
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-accent-amber/20 pt-6">
        {unavailable && onReviewDraft && <button type="button" className="focus-button" onClick={onReviewDraft}>Volver a mi borrador</button>}
        {!local && <Link
          href="/"
          className="rounded-md border border-violet-400/20 px-4 py-2 font-heading text-sm text-text-2 transition-colors hover:bg-violet-400/5 hover:text-text-1"
        >
          Volver al inicio
        </Link>}
      </div>
    </div>
  );
}
