/** Usage is counted per UTC day (rate_limits.day). In Argentina that day
 * changes at 21:00, so "come back tomorrow" would be wrong most of the time. */
export function nextQuotaReset(now = new Date()): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1));
}

/** Hour in the visitor's own time zone, as in "hoy a las 21:00". */
export function quotaResetPhrase(now = new Date()): string {
  const reset = nextQuotaReset(now);
  const time = reset.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false });
  return `${reset.toDateString() === now.toDateString() ? 'hoy' : 'mañana'} a las ${time}`;
}

/** Share of the daily allowance still available, from 0 to 1. The tightest
 * of both caps applies. Null means the ledger did not report it. */
export function quotaLeft(
  row: { remaining_tokens?: number | null; remaining_cost_cents?: number | null } | null | undefined,
  caps: { tokens: number; cents: number },
): number | null {
  const shares = [[row?.remaining_tokens, caps.tokens], [row?.remaining_cost_cents, caps.cents]]
    .flatMap(([left, cap]) => typeof left === 'number' && typeof cap === 'number' && cap > 0 ? [left / cap] : []);
  return shares.length ? Math.round(Math.min(1, Math.max(0, Math.min(...shares))) * 100) / 100 : null;
}

export const LOW_QUOTA = 0.2;
