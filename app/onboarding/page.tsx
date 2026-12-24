'use client';

import { useState } from 'react';
import { Room } from '@/components/layout/Room';
import { DynamicFlow } from '@/components/onboarding/DynamicFlow';
import { CartaForm } from '@/components/onboarding/CartaForm';
import { ModeSelector, type OnboardingEntryMode } from '@/components/onboarding/ModeSelector';
import { SeedFromChatgptFlow } from '@/components/onboarding/SeedFromChatgptFlow';
import { useAuth } from '@/lib/providers/auth-context';
import { SelfReportForm } from '@/components/assessment/SelfReportForm';

type Stage = 'mode-select' | 'flow' | 'seed-copy' | 'seed-verify' | 'assessment' | 'carta';

export default function OnboardingPage() {
  const { user, loading } = useAuth();
  const isDemo = process.env.NEXT_PUBLIC_DEMO_MODE === 'true';
  if (!isDemo && (loading || !user)) return <Room figure="entering" history={false} title={<>Un momento, <b>ya entramos.</b></>}>
    <p role="status">{loading ? 'Verificando tu sesión…' : 'Entrá a tu cuenta para empezar la entrevista.'}</p>
  </Room>;
  return <OnboardingContent key={isDemo ? 'demo' : user?.id} />;
}

function OnboardingContent() {
  const [stage, setStage] = useState<Stage>('mode-select');
  const [profileId, setProfileId] = useState<string | null>(null);
  const [seededSessionId, setSeededSessionId] = useState<string | null>(null);

  function handlePickMode(mode: OnboardingEntryMode) {
    setStage(mode === 'dynamic' ? 'flow' : 'seed-copy');
  }

  function handleSeeded(sessionId: string) {
    setSeededSessionId(sessionId);
    setStage('seed-verify');
  }

  function handleComplete(id: string) {
    setProfileId(id);
    setStage('assessment');
  }

  function handleBackToModeSelect() {
    setStage('mode-select');
  }

  if (stage === 'mode-select') {
    return <ModeSelector onPick={handlePickMode} />;
  }

  if (stage === 'seed-copy') {
    return <SeedFromChatgptFlow onSeeded={handleSeeded} onBack={handleBackToModeSelect} />;
  }

  if (stage === 'seed-verify' && seededSessionId) {
    return (
      <DynamicFlow
        seededSessionId={seededSessionId}
        onComplete={handleComplete}
      />
    );
  }

  if (stage === 'assessment' && profileId) {
    return <SelfReportForm profileId={profileId} onContinue={() => setStage('carta')} />;
  }

  if (stage === 'carta' && profileId) {
    return <CartaForm profileId={profileId} />;
  }

  return <DynamicFlow onComplete={handleComplete} />;
}
