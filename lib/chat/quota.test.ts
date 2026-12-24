import { describe, expect, it } from 'vitest';
import { LOW_QUOTA, nextQuotaReset, quotaLeft, quotaResetPhrase } from './quota';

describe('daily allowance', () => {
  it('renews with the UTC day used by the ledger', () => {
    // 20:30 in Buenos Aires, half an hour before the counter changes.
    expect(nextQuotaReset(new Date('2026-12-22T23:30:00Z')).toISOString()).toBe('2026-12-23T00:00:00.000Z');
    // 21:30 in Buenos Aires is already the next counter.
    expect(nextQuotaReset(new Date('2026-12-23T00:30:00Z')).toISOString()).toBe('2026-12-24T00:00:00.000Z');
    expect(nextQuotaReset(new Date('2026-12-31T12:00:00Z')).toISOString()).toBe('2027-01-01T00:00:00.000Z');
  });

  it('says the day and the hour instead of a vague tomorrow', () => {
    expect(quotaResetPhrase(new Date('2026-12-22T18:00:00Z'))).toMatch(/^(hoy|mañana) a las \d{2}:\d{2}$/);
  });

  it('reports the tightest cap and stays silent without data', () => {
    const caps = { tokens: 15000, cents: 200 };
    expect(quotaLeft({ remaining_tokens: 7500, remaining_cost_cents: 20 }, caps)).toBe(.1);
    expect(quotaLeft({ remaining_tokens: 3000, remaining_cost_cents: null }, caps)).toBe(.2);
    expect(quotaLeft({ remaining_tokens: -40, remaining_cost_cents: 200 }, caps)).toBe(0);
    expect(quotaLeft(null, caps)).toBeNull();
    expect(quotaLeft({}, caps)).toBeNull();
    expect(LOW_QUOTA).toBeLessThan(.5);
  });
});
