import { PlanWorkspace } from '@/components/plan/PlanWorkspace';
import { isDemoMode } from '@/lib/demo/seed';
import { ownerChatProfile } from '@/lib/profile/owner-chat';
import { PageRoot } from '@/components/layout/PageRoot';

export const metadata = { title: 'Actividades' };
export const dynamic = 'force-dynamic';

/** The plan is read in the browser. The answers behind it come from the server
 * projection, which already leaves out whatever the person withdrew. */
export default async function PlanPage() {
  const profile = isDemoMode() ? null : await ownerChatProfile();
  return <PageRoot><PlanWorkspace context={profile?.context} /></PageRoot>;
}
