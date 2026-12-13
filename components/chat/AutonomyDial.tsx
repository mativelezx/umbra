'use client';

export type AutonomyMode = 'mirror' | 'guide' | 'challenge';

export const AUTONOMY_OPTIONS: ReadonlyArray<{
  value: AutonomyMode;
  label: string;
  helper: string;
}> = [
  { value: 'mirror', label: 'Espejo', helper: 'Te devuelvo lo que decís sin interpretar.' },
  { value: 'guide', label: 'Guía', helper: 'Sumo preguntas para profundizar.' },
  { value: 'challenge', label: 'Reto', helper: 'Cuestiono tus supuestos con cuidado.' },
];

export function AutonomyDial({
  value,
  onChange,
}: {
  value: AutonomyMode;
  onChange: (next: AutonomyMode) => void;
}) {
  return (
    <div
      className="inline-flex items-center gap-1 rounded-full border border-violet-400/15 bg-umbra-shadow/30 p-1"
      role="radiogroup"
      aria-label="Modo de conversación"
    >
      {AUTONOMY_OPTIONS.map((opt, index) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            title={opt.helper}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(opt.value)}
            onKeyDown={event => {
              const direction = ['ArrowRight','ArrowDown'].includes(event.key) ? 1 : ['ArrowLeft','ArrowUp'].includes(event.key) ? -1 : 0;
              if (!direction) return;
              event.preventDefault();
              const next = (index + direction + AUTONOMY_OPTIONS.length) % AUTONOMY_OPTIONS.length;
              onChange(AUTONOMY_OPTIONS[next].value);
              event.currentTarget.parentElement?.querySelectorAll('button')[next].focus();
            }}
            className={
              active
                ? 'min-h-11 rounded-full bg-text-1 px-4 py-2 font-body text-sm text-white transition-colors duration-150'
                : 'min-h-11 rounded-full px-4 py-2 font-body text-sm text-text-3 transition-colors duration-150 hover:bg-umbra-shadow hover:text-text-1'
            }
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
