'use client';

import { useEffect, useMemo, useState, type Ref } from 'react';
import { ArrowRight, DownloadSimple } from '@phosphor-icons/react';
import { DashboardView } from '@/components/dashboard/DashboardView';
import { ActivityWorkspace } from '@/components/plan/ActivityWorkspace';
import { ExportWorkspace } from '@/components/export/ExportWorkspace';
import { AccountOptions, AccountPage, isAccountRoute } from '@/components/account/AccountOptions';
import AccountLayout from '@/components/account/AccountLayout';
import { LayoutShell } from '@/components/layout/LayoutShell';
import { WorkspaceViews } from '@/components/layout/WorkspaceViews';
import { ExampleAvatarProvider } from '@/components/ui/Companion';
import { Stage } from '@/components/ui/Stage';
import { ExamplePathProvider, WorkspaceLink } from '@/components/layout/WorkspaceLink';
import { DEMO_USER } from '@/lib/demo/seed';
import { sampleAreas, sampleProfile, sampleReading, sampleReport } from '@/lib/demo/interior';
import { buildAnaThesisConversations } from '@/lib/demo/ana-conversations';
import { personalContext } from '@/lib/profile/context';
import { RIDGE_V1_STATUS } from '@/lib/profile/dimension-display';
import { Today } from '@/components/today/Today';
import { ExampleChat, type ExampleConversation } from './ExampleChat';
import type { DailyTalk, ReflectionReview } from '@/types';

const options = {
  '/settings/profile': 'Ana es un personaje de ejemplo. Con tu cuenta podés cambiar cómo te llama Umbra y ver con qué email entrás.',
  '/settings/export': 'Descargá un archivo con las respuestas ficticias, las decisiones y los mensajes que escribiste en esta visita. En una cuenta, esta copia es aparte del informe.',
  '/settings/research-opt-out': 'En tu cuenta elegís si querés participar y te podés bajar cuando quieras. Este ejemplo no recibe ni envía permisos.',
  '/settings/delete': 'Con una cuenta, el borrado se confirma por email. En esta visita no hay ninguna cuenta para borrar.',
};
const routes = ['/dashboard', '/dashboard/perfil', '/chat', '/plan', '/export', '/settings', ...Object.keys(options)];

function ExampleAccount({ path, data }: { path: string; data: string }) {
  return <AccountLayout>{isAccountRoute(path) ? <AccountPage route={path} history={path !== '/settings/research-opt-out'}>
    <p>{options[path]}</p>
    {path === '/settings/export' && <div className="acts"><a className="act" download="umbra-ejemplo-ficticio.json" href={`data:application/json;charset=utf-8,${encodeURIComponent(data)}`}>
      <DownloadSimple size={21} aria-hidden="true" /> Descargar el ejemplo
    </a></div>}
  </AccountPage> : <AccountOptions />}</AccountLayout>;
}

/** Public, synthetic tour. State is local to the mounted example. A
 * fragment selects a view but cannot supply a profile or an API action. */
export function ExampleWorkspace() {
  const [path, setPath] = useState('/dashboard');
  const [decision, setDecision] = useState<{ review: ReflectionReview; revision: number }>({ review: 'unreviewed', revision: 0 });
  const [areas, setAreas] = useState(sampleAreas);
  const [conversation, setConversation] = useState<ExampleConversation>(() => ({
    enabled: true,
    messages: [],
    previous: buildAnaThesisConversations(personalContext(sampleProfile('unreviewed'))),
    key: 0,
  }));

  useEffect(() => {
    function navigate() {
      const next = '/' + window.location.hash.slice(1);
      if (next === '/main-content') return;
      setPath(routes.includes(next) ? next : '/dashboard');
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
    navigate();
    window.addEventListener('hashchange', navigate);
    return () => window.removeEventListener('hashchange', navigate);
  }, []);
  useEffect(() => {
    const main = document.getElementById('main-content');
    if (main && window.location.hash) main.focus({ preventScroll: true });
  }, [path]);

  const { profile, context } = useMemo(() => {
    const profile = sampleProfile(decision.review);
    profile.updatedAt = new Date(Date.parse(profile.updatedAt) + decision.revision * 1000).toISOString();
    return { profile, context: personalContext(profile) };
  }, [decision]);
  const removed = context.interview === 'dismissed';
  const narrative = removed ? null : sampleReading;
  function review(next: ReflectionReview) {
    const nextRevision = decision.revision + 1;
    const nextProfile = sampleProfile(next);
    nextProfile.updatedAt = new Date(Date.parse(nextProfile.updatedAt) + nextRevision * 1000).toISOString();
    const refreshed = new Map(buildAnaThesisConversations(personalContext(nextProfile)).map(t => [t.key, t]));
    setConversation(current => {
      const refreshThread = <T extends { key: number; preloaded?: boolean; messages: ExampleConversation['messages'] }>(thread: T): T => {
        const seed = thread.preloaded ? refreshed.get(thread.key) : undefined;
        return seed && thread.messages.length === seed.messages.length ? { ...thread, messages: seed.messages } : thread;
      };
      const nextCurrent = refreshThread(current);
      return {
        ...nextCurrent,
        focus: undefined,
        draft: '',
        previous: current.previous.map(refreshThread),
      };
    });
    setDecision({ review: next, revision: nextRevision });
  }
  function toggle(areaId: string, actionId: string, goalId: string) {
    setAreas(previous => previous.map(area => area.id !== areaId ? area : {
      ...area, actions: area.actions.map(action => action.id !== actionId ? action : {
        ...action, microGoals: action.microGoals.map(goal => goal.id === goalId ? { ...goal, completed: !goal.completed } : goal),
      }),
    }));
  }
  const setHistory = (enabled: boolean) => setConversation(current => ({ ...current, enabled, focus: undefined,
    previous: current.previous.map(thread => ({ ...thread, focus: undefined })) }));
  const chat = (daily: boolean, talk?: Ref<DailyTalk>, activity?: string, finished?: boolean) => <ExampleChat daily={daily} talk={talk} activity={activity} finished={finished} context={context}
    reviewState={decision.review}
    conversation={conversation} onChange={setConversation} onHistory={setHistory} onReview={review} />;
  return <ExamplePathProvider value={path}>
    <ExampleAvatarProvider><WorkspaceViews>
      <LayoutShell>
        {path === '/dashboard' && <Today firstName={DEMO_USER.full_name.split(' ')[0]} areas={removed ? [] : areas} context={context}
          history={conversation.enabled} onHistory={setHistory}
          onToggle={toggle} chat={(talk, activity, finished) => chat(true, talk, activity, finished)} example withdrawn={removed} />}
        {path === '/dashboard/perfil' && <DashboardView example onExampleReview={review} data={{
          fullName: DEMO_USER.full_name, createdAt: profile.createdAt, context, selfReport: sampleReport,
          bigFive: profile.bigFive, perDimensionStatus: RIDGE_V1_STATUS,
          archetype: profile.archetype, secondary: profile.archetypeSecondary ?? '', profileId: profile.id,
          narrativeContent: narrative, letter: null,
        }} />}
        {path === '/chat' && chat(false)}
        {path === '/plan' && (removed
          ? <Stage figure="offering" history={false}>
            <h1>Sin tu entrevista, <b>no hay actividades.</b></h1>
            <p>Salían de lo que contaste. Cuando apartaste la entrevista, se fueron con ella. Podés volver a incluirla desde tu perfil.</p>
            <div className="acts"><WorkspaceLink className="act" href="/dashboard/perfil">Revisar mi entrevista <ArrowRight size={18} aria-hidden="true" /></WorkspaceLink></div>
          </Stage>
          : <ActivityWorkspace example areas={areas} context={context} onToggle={toggle} />)}
        {path === '/export' && <ExportWorkspace data={{
          profile, narrative, plan: removed ? null : { areas }, userName: DEMO_USER.full_name,
        }} />}
        {path.startsWith('/settings') && <ExampleAccount path={path} data={JSON.stringify({
          example: true, sources: context.sources, review: decision.review, report: sampleReport,
          activities: removed ? [] : areas, conversation: conversation.messages, otherConversations: conversation.previous,
        }, null, 2)} />}
      </LayoutShell>
    </WorkspaceViews></ExampleAvatarProvider>
  </ExamplePathProvider>;
}
