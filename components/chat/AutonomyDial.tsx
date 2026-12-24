export type AutonomyMode = 'mirror' | 'guide' | 'challenge';

export const AUTONOMY_OPTIONS: ReadonlyArray<{
  value: AutonomyMode;
  label: string;
  helper: string;
}> = [
  { value: 'mirror', label: 'Espejo', helper: 'Te devuelve lo que decís, sin interpretar.' },
  { value: 'guide', label: 'Guía', helper: 'Hace preguntas y propone un paso.' },
  { value: 'challenge', label: 'Reto', helper: 'Busca otra explicación posible.' },
];
