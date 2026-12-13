'use client';

import { WorkspaceLink } from '@/components/layout/WorkspaceLink';
import { GenerationNotice } from '@/components/ui/GenerationNotice';

import { useActivePlan } from '@/components/plan/useActivePlan';
import { ArrowClockwise } from '@phosphor-icons/react';
import { Button } from '@/components/ui/Button';
import { PageTurn } from '@/components/onboarding/PageTurn';
import { ActivityWorkspace, PlanPlate } from '@/components/plan/ActivityWorkspace';

export default function PlanPage() {
  const { profileId, areas, loading, loadFailed, retryLoad, generating, saving, error, isDemo, generatePlan, toggleMicroGoal } = useActivePlan();

  if (areas?.some(area => area.actions.length)) {
    return (
      <ActivityWorkspace
        areas={areas}
        onToggle={toggleMicroGoal}
        saving={saving || generating}
        error={error}
        footer={!isDemo && <><GenerationNotice>La IA está en pausa. Podés seguir usando las actividades que ya guardaste.</GenerationNotice><Button variant="ghost" onClick={() => generatePlan(true)} loading={generating} disabled={saving}>
          <ArrowClockwise size={16} aria-hidden="true" /> Regenerar plan
        </Button></>}
      />
    );
  }
  return (
    <div className="open-spread">
      <PlanPlate />
      <div className="sheet-body plan-empty">
        {loading || generating ? (
          <div className="paper-wait"><PageTurn /><p role="status">{loading ? 'Buscando tus actividades…' : 'Preparando tus actividades…'}</p></div>
        ) : loadFailed ? (
          <>
            <h2>Tus actividades</h2>
            <p role="alert">{error}</p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <Button onClick={retryLoad}>Volver a cargar</Button>
              <WorkspaceLink href="/chat" className="inline-flex items-center min-h-11 underline underline-offset-4">Ir al chat</WorkspaceLink>
            </div>
          </>
        ) : (
          <>
            <h2>Un primer paso para esta semana</h2>
            <p>La IA toma lo que contaste y propone actividades con pasos concretos. Abrí la que te interese y marcá los que vayas haciendo.</p>
            {error && <p role="alert">{error}</p>}
            <GenerationNotice>La IA está en pausa. Mientras tanto, podés probar una práctica libre en Hoy.</GenerationNotice>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <Button onClick={() => generatePlan(false)} disabled={!profileId}>Generar mi plan</Button>
              <WorkspaceLink href="/dashboard" className="inline-flex items-center min-h-11 underline underline-offset-4">Hacer una práctica libre en Hoy</WorkspaceLink>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
