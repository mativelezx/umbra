'use client';

import { useEffect } from 'react';
import { Room } from '@/components/layout/Room';
import { DynamicFlow } from '@/components/onboarding/DynamicFlow';
import { CartaForm } from '@/components/onboarding/CartaForm';
import { ModeSelector, type OnboardingEntryMode } from '@/components/onboarding/ModeSelector';
import { SeedFromChatgptFlow } from '@/components/onboarding/SeedFromChatgptFlow';
import { useAuth } from '@/lib/providers/auth-context';
import { useOnboardingStore } from '@/lib/store/onboarding-store';
import { SelfReportForm } from '@/components/assessment/SelfReportForm';

export default function OnboardingPage() {
  const { user, loading } = useAuth();
  const isDemo = process.env.NEXT_PUBLIC_DEMO_MODE === 'true';
  const ownerKey = isDemo ? 'demo' : user?.id ?? null;

  useEffect(() => {
    if (ownerKey) {
      useOnboardingStore.getState().bindUser(ownerKey);
    }
  }, [ownerKey]);

  if (!isDemo && (loading || !user)) {
    return (
      <Room figure="entering" history={false} title={<>Un momento, <b>ya entramos.</b></>}>
        <p role="status">{loading ? 'Verificando tu sesión…' : 'Entrá a tu cuenta para empezar la entrevista.'}</p>
      </Room>
    );
  }
  return <OnboardingContent key={ownerKey ?? 'anon'} ownerKey={ownerKey ?? 'demo'} />;
}

function OnboardingContent({ ownerKey }: { ownerKey: string }) {
  const storeOwner = useOnboardingStore(state => state.ownerId);
  const storeStage = useOnboardingStore(state => state.stage);
  const storeProfileId = useOnboardingStore(state => state.profileId);
  const storeSeededSessionId = useOnboardingStore(state => state.seededSessionId);
  const storeSessionId = useOnboardingStore(state => state.sessionId);

  const sameOwner = storeOwner === ownerKey;
  const stage = sameOwner ? storeStage : 'mode-select';
  const profileId = sameOwner ? storeProfileId : null;
  const seededSessionId = sameOwner ? storeSeededSessionId : null;
  const sessionId = sameOwner ? storeSessionId : null;

  function ensureOwner() {
    if (useOnboardingStore.getState().ownerId !== ownerKey) {
      useOnboardingStore.getState().bindUser(ownerKey);
    }
  }

  function handlePickMode(mode: OnboardingEntryMode) {
    ensureOwner();
    if (mode === 'dynamic' && useOnboardingStore.getState().seededSessionId) {
      useOnboardingStore.getState().clearSession();
    }
    useOnboardingStore.getState().setStage(mode === 'dynamic' ? 'flow' : 'seed-copy');
  }

  function handleResume() {
    ensureOwner();
    useOnboardingStore.getState().setStage(seededSessionId ? 'seed-verify' : 'flow');
  }

  function handleSeeded(nextSessionId: string) {
    ensureOwner();
    useOnboardingStore.getState().setSeededSession(nextSessionId);
  }

  function handleComplete(id: string) {
    ensureOwner();
    useOnboardingStore.getState().setCompletedProfile(id);
  }

  function handleBackToModeSelect() {
    ensureOwner();
    useOnboardingStore.getState().setStage('mode-select');
  }

  if (stage === 'mode-select') {
    return (
      <ModeSelector
        onPick={handlePickMode}
        hasResumableSession={Boolean(sessionId)}
        onResume={sessionId ? handleResume : undefined}
      />
    );
  }

  if (stage === 'seed-copy') {
    return <SeedFromChatgptFlow onSeeded={handleSeeded} onBack={handleBackToModeSelect} />;
  }

  if (stage === 'seed-verify' && seededSessionId) {
    return (
      <DynamicFlow
        seededSessionId={seededSessionId}
        onComplete={handleComplete}
        onBackToModes={handleBackToModeSelect}
      />
    );
  }

  if (stage === 'assessment' && profileId) {
    return (
      <SelfReportForm
        profileId={profileId}
        onContinue={() => {
          ensureOwner();
          useOnboardingStore.getState().setStage('carta');
        }}
      />
    );
  }

  if (stage === 'carta' && profileId) {
    return <CartaForm profileId={profileId} />;
  }

  return <DynamicFlow onComplete={handleComplete} onBackToModes={handleBackToModeSelect} />;
}
