import { AccountOptions } from '@/components/account/AccountOptions';
import { PageRoot } from '@/components/layout/PageRoot';
import { canRestart } from '@/lib/account/restart';
import { isDemoMode } from '@/lib/demo/seed';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  // The browser only learns whether to draw the row, never the address.
  let restart = false;
  if (process.env.UMBRA_RESTART_EMAIL && !isDemoMode()) {
    const { data: { user } } = await (await createClient()).auth.getUser();
    restart = canRestart(user?.email);
  }
  return <PageRoot><AccountOptions restart={restart} /></PageRoot>;
}
