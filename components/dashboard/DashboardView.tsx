import type { describeSources } from '@/lib/onboarding/sources';
import type { contextForOwner } from '@/lib/profile/context';
import type { Archetype, BigFive, BigFiveSelfReport, ReflectionReview } from '@/types';
import type { PerDimensionStatus } from '@/lib/profile/dimension-display';
import { OwnerReflection } from '@/components/context/OwnerReflection';
import { InterviewAnswers } from '@/components/dashboard/InterviewAnswers';
import { Fold } from '@/components/dashboard/Fold';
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
  const { context } = data;
  const told = context?.reflection || (context?.interview === 'available' && context.sources.some(source => source.kind !== 'report' && source.answer));
  return (
      <ProfileWorkspace
        hasReading={Boolean(data.narrativeContent)}
        withdrawn={context?.interview === 'dismissed'}
        questionnaire={<SelfReportSummary report={data.selfReport ?? null} showRetake={!onExampleReview} />}
        interview={context && told && <>
          <OwnerReflection context={context} onExampleReview={onExampleReview} />
          <InterviewAnswers key={context.updatedAt} context={context} />
        </>}
        reading={onExampleReview && !data.narrativeContent
          ? <div className="reading-start"><h2>La entrevista quedó <b>afuera.</b></h2>
            <p>La lectura de ejemplo usaba esas respuestas. Podés volver a incluirla desde «Tu entrevista».</p></div>
          : <NarrativeSection key={context?.updatedAt} profileId={data.profileId} initialContent={data.narrativeContent} sources={context?.interview === 'available' ? data.sources : undefined} hasReport={Boolean(data.selfReport)} />}
        measurement={<BigFiveDimensions bigFive={data.bigFive} status={data.perDimensionStatus} hasSelfReport={Boolean(data.selfReport)} />}
        interpretation={<>
          <ArchetypeCard archetype={data.archetype} secondary={data.secondary} example={example} />
          <Fold title="Cuatro maneras de mirar lo mismo" hint="Las funciones de Jung, convertidas en preguntas"><JungAxisView /></Fold>
          <Fold title="Las otras figuras" hint="Seis personajes para comparar"><ArchetypeMap userArchetype={data.archetype} /></Fold>
        </>}
        letter={data.letter && <CartaFuturaCard example={example} letter={data.letter} />}
      />
  );
}
