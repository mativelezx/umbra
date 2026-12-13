'use client';

import { useEffect, useState } from 'react';
import { ExportWorkspace } from '@/components/export/ExportWorkspace';
import { Skeleton } from '@/components/ui/LoadingDimension';
import { createClient } from '@/lib/supabase/client';
import type { ReportExportData as ExportData } from '@/types';
import './print.css';

export default function ExportPage() {
  const [data, setData] = useState<ExportData | null>(null);
  const [retry, setRetry] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError(null);
      // Demo mode: load seed
      if (process.env.NEXT_PUBLIC_DEMO_MODE === 'true') {
        const seed = await import('@/lib/demo/seed');
        setData({
          profile: seed.DEMO_PROFILE,
          narrative: seed.DEMO_NARRATIVE,
          plan: { areas: seed.DEMO_PLAN.areas as unknown as ExportData['plan'] extends { areas: infer A } ? A : never },
          userName: seed.DEMO_USER.full_name,
        });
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

      const { data: profileMeta } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('id', user.id)
        .single();

      const { data: profileRow, error: profileError } = await supabase
        .from('psychological_profiles')
        .select('*')
        .eq('user_id', user.id)
        .eq('version', 1)
        .maybeSingle();

      if (profileError) throw new Error('profile_unavailable');
      if (!profileRow) {
        setError('Primero respondé las preguntas para crear tu lectura.');
        setLoading(false);
        return;
      }

      const { data: narrativeRow, error: narrativeError } = await supabase
        .from('narratives')
        .select('content')
        .eq('user_id', user.id)
        .eq('profile_id', profileRow.id)
        .gte('created_at', profileRow.updated_at)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      const { data: planRow, error: planError } = await supabase
        .from('development_plans')
        .select('areas')
        .eq('user_id', user.id)
        .eq('profile_id', profileRow.id)
        .gte('created_at', profileRow.updated_at)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      // An unavailable section is different from one that hasn't been created.
      if (narrativeError || planError) throw new Error('report_unavailable');
      setData({
        profile: {
          id: profileRow.id,
          userId: profileRow.user_id,
          bigFive: {
            openness: profileRow.openness ?? 50,
            conscientiousness: profileRow.conscientiousness ?? 50,
            extraversion: profileRow.extraversion ?? 50,
            agreeableness: profileRow.agreeableness ?? 50,
            neuroticism: profileRow.neuroticism ?? 50,
          },
          jungFunctions: profileRow.jung_functions ?? { Se: 50, Si: 50, Ne: 50, Ni: 50, Te: 50, Ti: 50, Fe: 50, Fi: 50 },
          archetype: profileRow.archetype,
          archetypeSecondary: profileRow.archetype_secondary ?? '',
          analysisRaw: profileRow.analysis_raw ?? undefined,
          inputMode: profileRow.input_mode,
          inputTexts: profileRow.input_texts ?? [],
          createdAt: profileRow.created_at,
          updatedAt: profileRow.updated_at,
        },
        narrative: narrativeRow?.content ?? null,
        plan: planRow ? { areas: planRow.areas as ExportData['plan'] extends { areas: infer A } ? A : never } : null,
        userName: profileMeta?.full_name ?? null,
      });
      setLoading(false);
    }
    void load().catch(() => {
      setError('No pudimos reunir todas las secciones del informe. Volvé a intentarlo.');
      setLoading(false);
    });
  }, [retry]);

  if (loading) {
    return (
      <>
        <div className="flex flex-col gap-6">
          <Skeleton className="h-12 w-1/2" />
          <Skeleton className="h-64" />
        </div>
      </>
    );
  }

  if (!data) {
    return <div className="mx-auto flex max-w-lg flex-col items-start gap-4 py-12">
      <h1>Tu informe</h1>
      <p role="alert">{error ?? 'No pudimos cargar tu perfil.'}</p>
      <button className="min-h-11 rounded-full bg-black px-5 text-sm text-white" type="button"
        onClick={() => setRetry(value => value + 1)}>Volver a cargar</button>
    </div>;
  }

  return <ExportWorkspace data={data} />;
}
