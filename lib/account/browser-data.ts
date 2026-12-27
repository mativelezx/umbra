import { useOnboardingStore } from '@/lib/store/onboarding-store';

/** Forgets what Umbra kept in this browser about the account. Only its own
 * names: the sign-in cookie and anything of another site stay untouched. */
export async function forgetBrowserData(): Promise<void> {
  useOnboardingStore.getState().bindUser(null);
  useOnboardingStore.persist.clearStorage();
  const own = (name: string | null | undefined): name is string => !!name?.startsWith('umbra');
  // Blocked storage has nothing to forget and must not stop the restart.
  for (const area of ['localStorage', 'sessionStorage'] as const) {
    try { Object.keys(window[area]).filter(own).forEach(name => window[area].removeItem(name)); } catch { /* Blocked. */ }
  }
  try { for (const name of await caches.keys()) if (own(name)) await caches.delete(name); } catch { /* Not available. */ }
  try { for (const { name } of await indexedDB.databases()) if (own(name)) indexedDB.deleteDatabase(name); } catch { /* Not available. */ }
}
