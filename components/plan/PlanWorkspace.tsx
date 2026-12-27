'use client';

import { ArrowClockwise } from '@phosphor-icons/react';
import { WorkspaceLink } from '@/components/layout/WorkspaceLink';
import { GenerationNotice } from '@/components/ui/GenerationNotice';
import { Stage } from '@/components/ui/Stage';
import { StepDetails } from '@/components/ui/StepDetails';
import type { PersonalContext } from '@/types';
import { ActivityWorkspace } from './ActivityWorkspace';
import { useActivePlan } from './useActivePlan';

export function PlanWorkspace({ context }: { context?: PersonalContext }) {
  const { profileId, areas, loading, loadFailed, retryLoad, generating, saving, error, isDemo, generatePlan, toggleMicroGoal } = useActivePlan();

  if (areas?.some(area => area.actions.length)) {
    return <ActivityWorkspace areas={areas} context={context} onToggle={toggleMicroGoal} saving={saving || generating} error={error}
      footer={!isDemo && <>
        <GenerationNotice>La IA está en pausa. Podés seguir usando las actividades que ya guardaste.</GenerationNotice>
        <button type="button" className="quiet-act" onClick={() => generatePlan(true)} disabled={saving || generating}>
          <ArrowClockwise size={18} aria-hidden="true" /> {generating ? 'Buscando otras…' : 'Pedir otras actividades'}
        </button>
      </>} />;
  }
  if (loading || generating) return <Stage figure="wondering" history={generating}>
    <h1>{loading ? 'Buscando' : 'Leyendo lo que contaste'} <b>{loading ? 'tus actividades…' : 'para proponerte algo…'}</b></h1>
    <p role="status">{loading ? 'Un momento.' : 'Preparando tus actividades. No cierres esta página.'}</p>
  </Stage>;
  if (loadFailed) return <Stage figure="lost" history={false}>
    <h1>No pudimos leer <b>tus actividades.</b></h1>
    <p role="alert">{error}</p>
    <div className="acts">
      <button type="button" className="act" onClick={retryLoad}>Volver a cargar</button>
      <WorkspaceLink href="/chat" className="quiet-act">Ir al chat</WorkspaceLink>
    </div>
  </Stage>;
  return <Stage figure="offering" history={false} priority>
    <h1>Seis actividades, <b>a partir de lo que contaste.</b></h1>
    <p>La IA lee tu entrevista y propone tres temas, con dos actividades cada uno. Vos elegís cuál probar, o ninguna.</p>
    {error && <p role="alert">{error}</p>}
    <GenerationNotice>La IA está en pausa. Mientras tanto, podés probar una práctica libre en Hoy.</GenerationNotice>
    <div className="acts">
      <button type="button" className="act" onClick={() => generatePlan(false)} disabled={!profileId}>Preparar mis actividades</button>
      <WorkspaceLink href="/dashboard" className="quiet-act">Hacer una práctica libre</WorkspaceLink>
      <StepDetails step="activities" />
    </div>
  </Stage>;
}
