'use client';

import { ChatShell, type ChatShellProfile } from '@/components/chat/ChatShell';
import { useActivePlan } from '@/components/plan/useActivePlan';
import { useViewPreference } from '@/components/layout/WorkspaceViews';
import { starterActivities } from './starter';
import { Today } from './Today';

export function DailyWorkspace({ profile }: { profile: ChatShellProfile }) {
  const { areas, saving, loading, error, loadFailed, retryLoad, toggleMicroGoal } = useActivePlan();
  const [visit, updateVisit] = useViewPreference('visitSteps', null);
  const [history, setHistory] = useViewPreference('chatContext', true);
  const scope = JSON.stringify([profile.context?.profileId,profile.context?.updatedAt]);
  const done = visit?.scope === scope ? visit.done : [];
  const starter = !loading && !error && !areas?.some(area => area.actions.length);
  return <Today firstName={profile.firstName} context={profile.context} areas={starter ? starterActivities(profile.context,done) : areas ?? []}
    history={history} onHistory={setHistory}
    loading={loading} saving={saving} error={error} retry={loadFailed ? retryLoad : undefined} starter={starter}
    onToggle={starter ? (_area, _action, goal) => {
      updateVisit({ scope, done:done.includes(goal) ? done.filter(id => id !== goal) : [...done,goal] });
    } : toggleMicroGoal}
    chat={(talk,activity,finished) => <ChatShell profile={profile} daily talk={talk} activity={activity} finished={finished} />} />;
}
