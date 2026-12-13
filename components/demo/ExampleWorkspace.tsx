'use client';

import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, DownloadSimple } from '@phosphor-icons/react';
import { DashboardView } from '@/components/dashboard/DashboardView';
import { ActivityWorkspace } from '@/components/plan/ActivityWorkspace';
import { ExportWorkspace } from '@/components/export/ExportWorkspace';
import { AccountOptions } from '@/components/account/AccountOptions';
import AccountLayout from '@/components/account/AccountLayout';
import { LayoutShell } from '@/components/layout/LayoutShell';
import { WorkspaceViews } from '@/components/layout/WorkspaceViews';
import { ExampleAvatarProvider } from '@/components/ui/Companion';
import { ExamplePathProvider, WorkspaceLink } from '@/components/layout/WorkspaceLink';
import { DEMO_USER } from '@/lib/demo/seed';
import { sampleAreas, sampleProfile, sampleReading, sampleReport } from '@/lib/demo/interior';
import { personalContext } from '@/lib/profile/context';
import { RIDGE_V1_STATUS } from '@/lib/profile/dimension-display';
import { Today } from '@/components/today/Today';
import { ExampleChat, type ExampleConversation } from './ExampleChat';
import type { ReflectionReview } from '@/types';
import styles from './Example.module.css';

const options = {
  '/settings/profile': ['Tu perfil', 'Ana Demo es un personaje ficticio. Con una cuenta podés modificar tu nombre visible y consultar el correo asociado.'],
  '/settings/export': ['Bajar todos mis datos', 'Podés descargar un JSON con las respuestas ficticias del ejemplo, las decisiones y los mensajes que escribiste en esta visita. En una cuenta, la copia de datos es independiente del informe de lectura.'],
  '/settings/research-opt-out': ['Modo investigación', 'En tu cuenta elegís si querés participar en la investigación y podés retirar tu autorización. Este ejemplo no recibe ni envía autorizaciones.'],
  '/settings/delete': ['Eliminar cuenta', 'Con una cuenta, la eliminación requiere confirmación por correo. En esta visita no hay una cuenta para borrar.'],
};
const routes = ['/dashboard', '/dashboard/perfil', '/chat', '/plan', '/export', '/settings', ...Object.keys(options)];

function ExampleAccount({ path, data }: { path: string; data: string }) {
  const option = options[path as keyof typeof options];
  return <AccountLayout>{option ? <section className={styles.account}>
    <h1>{option[0]}</h1><p>{option[1]}</p>
    {path === '/settings/export' && <a className={styles.download} download="umbra-ejemplo-ficticio.json"
      href={`data:application/json;charset=utf-8,${encodeURIComponent(data)}`}>
      <DownloadSimple size={18} aria-hidden="true" /> Descargar ejemplo en JSON
    </a>}
    <WorkspaceLink href="/settings"><ArrowLeft size={18} aria-hidden="true" /> Volver a mi cuenta</WorkspaceLink>
  </section> : <AccountOptions />}</AccountLayout>;
}

/** Public, synthetic tour. State is local to the mounted example. A
 * fragment selects a view but cannot supply a profile or an API action. */
export function ExampleWorkspace() {
  const [path, setPath] = useState('/dashboard');
  const [decision, setDecision] = useState<{ review: ReflectionReview; revision: number }>({ review: 'unreviewed', revision: 0 });
  const [areas, setAreas] = useState(sampleAreas);
  const [conversation, setConversation] = useState<ExampleConversation>({ enabled: true, messages: [], previous: [], key: 0 });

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
    return { profile, context:personalContext(profile) };
  }, [decision]);
  const removed = context.interview === 'dismissed';
  const narrative = removed ? null : sampleReading;
  function review(next: ReflectionReview) {
    setConversation(current => ({ ...current, focus: undefined, draft: '' }));
    setDecision(previous => ({ review: next, revision: previous.revision + 1 }));
  }
  function toggle(areaId: string, actionId: string, goalId: string) {
    setAreas(previous => previous.map(area => area.id !== areaId ? area : {
      ...area, actions: area.actions.map(action => action.id !== actionId ? action : {
        ...action, microGoals: action.microGoals.map(goal => goal.id === goalId ? { ...goal, completed: !goal.completed } : goal),
      }),
    }));
  }
  const chat = (daily: boolean, activity?: string, finished?: boolean) => <ExampleChat daily={daily} activity={activity} finished={finished} context={context}
    conversation={conversation} onChange={setConversation} onReview={review} />;
  return <ExamplePathProvider value={path}>
    <ExampleAvatarProvider><WorkspaceViews>
      <LayoutShell>
        {path === '/dashboard' && <Today firstName={DEMO_USER.full_name.split(' ')[0]} areas={removed ? [] : areas}
          onToggle={toggle} chat={(activity, finished) => chat(true, activity, finished)} example withdrawn={removed} />}
        {path === '/dashboard/perfil' && <DashboardView example onExampleReview={review} data={{
          fullName: DEMO_USER.full_name, createdAt: profile.createdAt, context, selfReport: sampleReport,
          bigFive: profile.bigFive, perDimensionStatus: RIDGE_V1_STATUS,
          archetype: profile.archetype, secondary: profile.archetypeSecondary ?? '', profileId: profile.id,
          narrativeContent: narrative, letter: null,
        }} />}
        {path === '/chat' && chat(false)}
        {path === '/plan' && (removed
          ? <section className={styles.withdrawn}><h1>Actividades</h1>
            <p>Al retirar la entrevista, también se apartan las actividades preparadas a partir de ella. Podés volver a incluirla desde «Tu entrevista».</p>
            <WorkspaceLink href="/dashboard/perfil">Volver a mi perfil</WorkspaceLink>
          </section>
          : <ActivityWorkspace example areas={areas} onToggle={toggle} />)}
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
