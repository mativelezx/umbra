/** A disc that fills up, for amounts that need no figure: how many answers are
 * in, or how much somebody agrees. It never stands for a result. */
export function Moon({ part, size = 24 }: { part: number; size?: number }) {
  const lit = Math.min(1, Math.max(0, part));
  const edge = Math.abs(1 - 2 * lit) * 9;
  return <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" data-moon="">
    <circle cx="12" cy="12" r="10.9" fill="none" stroke="currentColor" strokeWidth="1.4" />
    {lit > 0 && <path d={`M12 3A9 9 0 0 1 12 21A${edge} 9 0 0 ${lit < .5 ? 0 : 1} 12 3`} fill="currentColor" />}
  </svg>;
}
