/** Only the demonstration account can start over. Read on the server: neither
 * the address nor the reason for a refusal ever travels to the browser. */
export function canRestart(email: string | null | undefined): boolean {
  const allowed = process.env.UMBRA_RESTART_EMAIL?.trim().toLowerCase();
  return !!allowed && email?.trim().toLowerCase() === allowed;
}
