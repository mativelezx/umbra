import type { describeSources } from '@/lib/onboarding/sources';
import type { contextForOwner } from '@/lib/profile/context';
import type { Archetype, BigFive, BigFiveSelfReport, ReflectionReview } from '@/types';
import type { PerDimensionStatus } from '@/lib/profile/dimension-display';
import { OwnerReflection } from '@/components/context/OwnerReflection';
import { ArchetypeCard } from '@/components/dashboard/ArchetypeCard';
import { NarrativeSection } from '@/components/dashboard/NarrativeSection';
import { BigFiveDimensions } from '@/components/dashboard/BigFiveDimensions';
import { JungAxisView } from '@/components/dashboard/JungAxisView';
import { ArchetypeMap } from '@/components/dashboard/ArchetypeMap';
import { CartaFuturaCard } from '@/components/dashboard/CartaFuturaCard';
import { ProfileWorkspace } from '@/components/dashboard/ProfileWorkspace';
import { SelfReportSummary } from '@/components/assessment/SelfReportSummary';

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

export function DashboardView({ data, example = false, onExampleReview }: {
  data: DashboardData;
  example?: boolean;
  onExampleReview?: (review: ReflectionReview) => void;
}) {
  return (
      <ProfileWorkspace
        hasReading={Boolean(data.narrativeContent)}
        context={data.context}
        firstName={data.fullName?.split(' ')[0]}
        questionnaire={<SelfReportSummary report={data.selfReport ?? null} showRetake={!onExampleReview} />}
        interview={data.context?.reflection && <OwnerReflection context={data.context} onExampleReview={onExampleReview} />}
        reading={onExampleReview && !data.narrativeContent
          ? <div className="reading-start"><h3>La entrevista quedó afuera.</h3>
            <p>La lectura de ejemplo usaba esas respuestas. Podés volver a incluirla desde «Tu entrevista».</p></div>
          : <NarrativeSection key={data.context?.updatedAt} profileId={data.profileId} initialContent={data.narrativeContent} sources={data.context?.interview === 'available' ? data.sources : undefined} hasReport={Boolean(data.selfReport)} />}
        measurement={<BigFiveDimensions bigFive={data.bigFive} status={data.perDimensionStatus} hasSelfReport={Boolean(data.selfReport)} />}
        interpretation={<div className="symbolic-view">
          <div className="mb-5"><h2 className="focus-title">Una mirada simbólica</h2><p className="mt-3 max-w-2xl text-sm text-text-2">Una metáfora puede ayudarte a mirar lo que contaste desde otro ángulo. Leela como una pregunta abierta.</p></div>
          <ArchetypeCard archetype={data.archetype} secondary={data.secondary} example={example} />
          <details className="activity-rationale">
            <summary>Explorar funciones cognitivas y otros arquetipos</summary>
            <JungAxisView />
            <div className="mt-8"><ArchetypeMap userArchetype={data.archetype} /></div>
          </details>
        </div>}
        letter={data.letter && <CartaFuturaCard example={example} letter={data.letter} />}
      />
  );
}
