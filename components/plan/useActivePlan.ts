'use client';

import { useEffect, useRef, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { quotaResetPhrase } from '@/lib/chat/quota';
import type { DevelopmentArea as Area } from '@/types';

/** Both views use the same current-plan constraint, optimistic update and
 * rollback. The public, in-memory tour does not instantiate this hook. */
export function useActivePlan() {
  const [planId, setPlanId] = useState<string | null>(null);
  const [areas, setAreas] = useState<Area[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);
  const [loadFailed, setLoadFailed] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [profileId, setProfileId] = useState<string | null>(null);
  const isDemo = process.env.NEXT_PUBLIC_DEMO_MODE === 'true';

  useEffect(() => {
    let active = true;
    async function init() {
      setLoadFailed(false);
      setLoading(true);
      setError(null);

      // Demo mode: load seed plan
      if (process.env.NEXT_PUBLIC_DEMO_MODE === 'true') {
        const seed = await import('@/lib/demo/seed');
        if (!active) return;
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
      if (!active) return;
      if (!user) {
        setLoadFailed(true);
        setError('Volvé a entrar para ver tus actividades.');
        setLoading(false);
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from('psychological_profiles')
        .select('id, updated_at')
        .eq('user_id', user.id)
        .eq('version', 1)
        .maybeSingle();

      if (!active) return;
      if (profileError) throw profileError;
      if (!profile) {
        setError('Primero completá la entrevista.');
        setLoading(false);
        return;
      }
      setProfileId(profile.id);

      const { data: existing, error: planError } = await supabase
        .from('development_plans')
        .select('id, areas')
        .eq('user_id', user.id)
        .eq('profile_id', profile.id)
        .gte('created_at', profile.updated_at)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!active) return;
      if (planError) throw planError;
      if (existing) {
        setPlanId(existing.id);
        setAreas(existing.areas as Area[]);
      }
      setLoading(false);
    }
    void init().catch(() => {
      if (!active) return;
      setLoadFailed(true);
      setError('No pudimos cargar tus actividades. Podés volver a intentarlo.');
      setLoading(false);
    });
    return () => { active = false; };
  }, [attempt]);

  function retryLoad() {
    if (loadFailed && !loading) setAttempt(previous => previous + 1);
  }

  async function generatePlan(regenerate: boolean) {
    if (loadFailed || !profileId || profileId.startsWith('demo-') || savingRef.current || generating) return;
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
      const reason = e instanceof Error ? e.message : '';
      setError(reason === 'session_expired' ? 'Tu sesión venció. Volvé a entrar para pedir el plan.'
        : reason === 'consent_required' ? 'Revisá el consentimiento antes de pedir un plan.'
        : reason === 'invalid_plan'
        ? areas ? 'El nuevo plan llegó incompleto. Conservamos el anterior y tus marcas.'
          : 'La IA devolvió un plan que no pudimos verificar. Podés volver a pedirlo o empezar con la práctica de Hoy.'
        : reason === 'rate_limited' || reason === 'budget_exceeded'
        ? `Llegaste al límite de uso de hoy. Se renueva ${quotaResetPhrase()}. Mientras tanto podés seguir con las actividades que ya tenés.`
        : areas ? 'No pudimos renovar el plan. Tus actividades anteriores siguen disponibles.'
        : 'No pudimos crear el plan. Podés volver a intentarlo o hacer una práctica libre en Hoy.');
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
      setError('No pudimos guardar el cambio. Restauramos la marca anterior. Podés intentarlo de nuevo.');
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  return { profileId, areas, loading, loadFailed, retryLoad, generating, saving, error, isDemo, generatePlan, toggleMicroGoal };
}
