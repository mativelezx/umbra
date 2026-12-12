'use client';

import { GenerationNotice } from '@/components/ui/GenerationNotice';

import { useEffect, useRef, useState } from 'react';
import { ArrowClockwise } from '@phosphor-icons/react';
import { Button } from '@/components/ui/Button';
import { PageTurn } from '@/components/onboarding/PageTurn';
import { createClient } from '@/lib/supabase/client';
import { ActivityWorkspace, PlanPlate } from '@/components/plan/ActivityWorkspace';
import type { DevelopmentArea as Area } from '@/types';


export default function PlanPage() {
  const [planId, setPlanId] = useState<string | null>(null);
  const [areas, setAreas] = useState<Area[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [profileId, setProfileId] = useState<string | null>(null);
  const isDemo = process.env.NEXT_PUBLIC_DEMO_MODE === 'true';

  useEffect(() => {
    async function init() {
      setLoading(true);
      setError(null);

      // Demo mode: load seed plan
      if (process.env.NEXT_PUBLIC_DEMO_MODE === 'true') {
        const seed = await import('@/lib/demo/seed');
        setProfileId(seed.DEMO_PROFILE_ID);
        setPlanId('demo-plan-0000-0000-000000000001');
        setAreas(seed.DEMO_PLAN.areas as Area[]);
        setLoading(false);
        return;
      }

      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setError('No autenticado');
        setLoading(false);
        return;
      }

      const { data: profile } = await supabase
        .from('psychological_profiles')
        .select('id, updated_at')
        .eq('user_id', user.id)
        .eq('version', 1)
        .maybeSingle();

      if (!profile) {
        setError('Primero completá el onboarding.');
        setLoading(false);
        return;
      }
      setProfileId(profile.id);

      const { data: existing } = await supabase
        .from('development_plans')
        .select('id, areas')
        .eq('user_id', user.id)
        .eq('profile_id', profile.id)
        .gte('created_at', profile.updated_at)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (existing) {
        setPlanId(existing.id);
        setAreas(existing.areas as Area[]);
      }
      setLoading(false);
    }
    init();
  }, []);

  async function generatePlan(regenerate: boolean) {
    if (!profileId || profileId.startsWith('demo-') || savingRef.current || generating) return;
    setGenerating(true);
    setError(null);
    try {
      const res = await fetch('/api/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profileId, regenerate }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error ?? 'plan_failed');
      }
      setPlanId(data.data.planId);
      setAreas(data.data.areas);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'unknown');
    } finally {
      setGenerating(false);
    }
  }

  async function toggleMicroGoal(areaId: string, actionId: string, goalId: string) {
    if (!areas || !planId || savingRef.current || generating) return;
    const previousAreas = areas;
    setError(null);
    const newAreas = areas.map((area) =>
      area.id !== areaId
        ? area
        : {
            ...area,
            actions: area.actions.map((action) =>
              action.id !== actionId
                ? action
                : {
                    ...action,
                    microGoals: action.microGoals.map((goal) =>
                      goal.id !== goalId ? goal : { ...goal, completed: !goal.completed },
                    ),
                  },
            ),
          },
    );
    setAreas(newAreas);

    // Demo mode: state-only, no persistence
    if (process.env.NEXT_PUBLIC_DEMO_MODE === 'true') return;

    savingRef.current = true;
    setSaving(true);
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('session_expired');
      const { data: saved, error: saveError } = await supabase.from('development_plans')
        .update({ areas: newAreas }).eq('id', planId).eq('user_id', user.id)
        .select('id').single();
      if (saveError || !saved) throw new Error('save_failed');
    } catch {
      setAreas(previousAreas);
      setError('No pudimos guardar el cambio. Volvimos al estado anterior; podés intentarlo de nuevo.');
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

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
        ) : (
          <>
            <h2>Un primer paso para esta semana</h2>
            <p>La IA toma lo que contaste y propone actividades con pasos concretos. Abrí la que te interese y marcá los que vayas haciendo.</p>
            {error && <p role="alert">{error}</p>}
            <GenerationNotice>La IA está en pausa. Mientras tanto, en «Tu cuestionario» hay preguntas para llevar a tu día.</GenerationNotice>
            <Button onClick={() => generatePlan(false)} disabled={!profileId}>Generar mi plan</Button>
          </>
        )}
      </div>
    </div>
  );
}
