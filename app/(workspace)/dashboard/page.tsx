import { describeSources } from '@/lib/onboarding/sources';
import { contextForOwner } from '@/lib/profile/context';
import { OwnerReflection } from '@/components/context/OwnerReflection';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { ArchetypeCard } from '@/components/dashboard/ArchetypeCard';
import { NarrativeSection } from '@/components/dashboard/NarrativeSection';
import { BigFiveDimensions } from '@/components/dashboard/BigFiveDimensions';
import { JungAxisView } from '@/components/dashboard/JungAxisView';
import { ArchetypeMap } from '@/components/dashboard/ArchetypeMap';
import { CartaFuturaCard } from '@/components/dashboard/CartaFuturaCard';
import { ProfileWorkspace } from '@/components/dashboard/ProfileWorkspace';
import { SelfReportSummary } from '@/components/assessment/SelfReportSummary';
import { extractSelfReport } from '@/lib/assessment/bfi2s';
import type { Archetype, BigFive, BigFiveSelfReport } from '@/types';
import {
  extractPerDimensionStatus,
  RIDGE_V1_STATUS,
  type PerDimensionStatus,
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

export const dynamic = 'force-dynamic';

interface DashboardData {
  context?: ReturnType<typeof contextForOwner>;
  selfReport?: BigFiveSelfReport | null;
  fullName: string | null;
  createdAt: string;
  bigFive: BigFive;
  perDimensionStatus: PerDimensionStatus;
  sources?: ReturnType<typeof describeSources>;
  archetype: Archetype;
  secondary: string;
  profileId: string;
  narrativeContent: string | null;
  letter: {
    id: string;
    content: string;
    unlock_at: string;
    written_at: string;
  } | null;
}

function DashboardView({ data }: { data: DashboardData }) {
  return (
      <ProfileWorkspace
        hasReading={Boolean(data.narrativeContent)}
        firstName={data.fullName?.split(' ')[0]}
        questionnaire={<SelfReportSummary report={data.selfReport ?? null} />}
        hasReflection={Boolean(data.context?.reflection)}
        reading={<>
          {data.context && <OwnerReflection context={data.context} />}
          <NarrativeSection key={data.context?.updatedAt} profileId={data.profileId} initialContent={data.narrativeContent} sources={data.context?.interview === 'available' ? data.sources : undefined} hasReport={Boolean(data.selfReport)} />
        </>}
        measurement={<BigFiveDimensions bigFive={data.bigFive} status={data.perDimensionStatus} hasSelfReport={Boolean(data.selfReport)} />}
        interpretation={<div className="symbolic-view">
          <div className="mb-5"><h2 className="focus-title">Una mirada simbólica</h2><p className="mt-3 max-w-2xl text-sm text-text-2">Una metáfora puede ayudarte a mirar lo que contaste desde otro ángulo. Leela como una pregunta abierta.</p></div>
          <ArchetypeCard archetype={data.archetype} secondary={data.secondary} />
          <details className="activity-rationale">
            <summary>Explorar funciones cognitivas y otros arquetipos</summary>
            <JungAxisView />
            <div className="mt-8"><ArchetypeMap userArchetype={data.archetype} /></div>
          </details>
        </div>}
        letter={data.letter && <CartaFuturaCard example={isDemoMode()} letter={data.letter} />}
      />
  );
}

export default async function DashboardPage() {
  if (isDemoMode()) {
    return (
      <DashboardView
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
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  const { data: profileRow } = await supabase
    .from('psychological_profiles')
    .select('*')
    .eq('user_id', user.id)
    .eq('version', 1)
    .maybeSingle();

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
  );
}
