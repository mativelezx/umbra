import { DashboardView } from '@/components/dashboard/DashboardView';
import { PageRoot } from '@/components/layout/PageRoot';
import { describeSources } from '@/lib/onboarding/sources';
import { contextForOwner } from '@/lib/profile/context';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { extractSelfReport } from '@/lib/assessment/bfi2s';
import type { Archetype, BigFive } from '@/types';
import {
  extractPerDimensionStatus,
  RIDGE_V1_STATUS,
} from '@/lib/profile/dimension-display';
import {
  DEMO_BIG_FIVE,
  DEMO_ARCHETYPE,
  DEMO_ARCHETYPE_SECONDARY,
  DEMO_PROFILE_ID,
  DEMO_NARRATIVE,
  DEMO_CARTA_LETTER,
  DEMO_USER,
  isDemoMode,
} from '@/lib/demo/seed';

export const metadata = { title: 'Perfil' };
export const dynamic = 'force-dynamic';

export default async function ProfilePage() {
  if (isDemoMode()) {
    return (
      <PageRoot>
        <DashboardView example
          data={{
            fullName: DEMO_USER.full_name,
            createdAt: DEMO_USER.created_at,
            bigFive: DEMO_BIG_FIVE,
            perDimensionStatus: RIDGE_V1_STATUS,
            archetype: DEMO_ARCHETYPE,
            secondary: DEMO_ARCHETYPE_SECONDARY,
            profileId: DEMO_PROFILE_ID,
            narrativeContent: DEMO_NARRATIVE,
            letter: {
              id: DEMO_CARTA_LETTER.id,
              content: DEMO_CARTA_LETTER.content,
              unlock_at: DEMO_CARTA_LETTER.unlock_at,
              written_at: DEMO_CARTA_LETTER.written_at,
            },
          }}
        />
      </PageRoot>
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  const { data: profileRow, error: profileError } = await supabase
    .from('psychological_profiles')
    .select('*')
    .eq('user_id', user.id)
    .eq('version', 1)
    .maybeSingle();

  if (profileError) throw new Error('profile_unavailable');
  if (!profileRow) {
    redirect('/onboarding');
  }

  const bigFive: BigFive = {
    openness: profileRow.openness ?? 50,
    conscientiousness: profileRow.conscientiousness ?? 50,
    extraversion: profileRow.extraversion ?? 50,
    agreeableness: profileRow.agreeableness ?? 50,
    neuroticism: profileRow.neuroticism ?? 50,
  };

  const archetype = (profileRow.archetype ?? 'sage') as Archetype;
  const secondary = profileRow.archetype_secondary ?? '';

  const perDimensionStatus = extractPerDimensionStatus(profileRow.analysis_raw);
  const sources = describeSources(Array.isArray(profileRow.input_texts)
    ? profileRow.input_texts.filter((text: unknown) => typeof text === 'string') : []);

  const { data: profileMeta } = await supabase
    .from('profiles')
    .select('full_name, created_at')
    .eq('id', user.id)
    .single();

  const { data: narrativeRow } = await supabase
    .from('narratives')
    .select('content')
    .eq('user_id', user.id)
    .eq('profile_id', profileRow.id)
    .gte('created_at', profileRow.updated_at)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  const { data: letterRow } = await supabase
    .from('future_letters')
    .select('id, content, unlock_at, written_at')
    .eq('user_id', user.id)
    .order('written_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  return (
    <PageRoot>
      <DashboardView
        data={{
          context: contextForOwner(profileRow),
          selfReport: extractSelfReport(profileRow.analysis_raw),
          fullName: profileMeta?.full_name ?? null,
          createdAt: profileMeta?.created_at ?? profileRow.created_at,
          bigFive,
          perDimensionStatus,
          archetype,
          secondary,
          profileId: profileRow.id,
          narrativeContent: narrativeRow?.content ?? null,
          sources,
          letter: letterRow ?? null,
        }}
      />
    </PageRoot>
  );
}
