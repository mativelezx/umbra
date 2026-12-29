import { z } from 'zod';

// Server-only allowlist of dedicated, synthetic accounts. No passwords or
// privileged database access. Supabase still authenticates every sign-in.
const account = z.string().regex(/^umbra-(?:presentacion|ensayo)-[a-z0-9]{12}@test\.local$/);
const schema = z.object({ live: account, rehearsal: account.optional() });

function accounts() {
  try {
    return schema.parse(JSON.parse(process.env.UMBRA_DEFENSE_ACCOUNTS ?? ''));
  } catch {
    return null;
  }
}

export function defenseLogin(name: string) {
  return name.trim().toLowerCase() === 'matiasvelez' ? accounts()?.live ?? null : null;
}

export function isDefenseAccount(email: string | undefined) {
  const list = accounts();
  return !!list && !!email && (list.live === email || list.rehearsal === email);
}
