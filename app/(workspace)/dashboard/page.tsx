import { redirect } from 'next/navigation';
import { isDemoMode } from '@/lib/demo/seed';
import { ownerChatProfile } from '@/lib/profile/owner-chat';
import { DailyWorkspace } from '@/components/today/DailyWorkspace';

export const dynamic = 'force-dynamic';

export default async function TodayPage() {
  if (isDemoMode()) redirect('/interior');
  const profile = await ownerChatProfile();
  if (!profile) redirect('/onboarding');
  return <DailyWorkspace profile={profile} />;
}
