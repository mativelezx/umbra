import { z } from 'zod';

const Aliases = z.record(z.string(), z.string().trim().pipe(z.email()));
const plain = (name: string) => name.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** The address behind a short name, or null. A missing or broken setting reads
 * as an unknown name, so nothing outside can tell one from the other. */
export function emailForAlias(name: string): string | null {
  try {
    const aliases = Aliases.parse(JSON.parse(process.env.UMBRA_LOGIN_ALIASES ?? ''));
    const wanted = plain(name);
    return Object.entries(aliases).find(([alias]) => plain(alias) === wanted)?.[1] ?? null;
  } catch {
    return null;
  }
}
