'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type OnboardingStage = 'mode-select' | 'flow' | 'seed-copy' | 'seed-verify' | 'assessment' | 'carta';

interface OnboardingStore {
  ownerId: string | null;
  sessionId: string | null;
  stage: OnboardingStage;
  profileId: string | null;
  seededSessionId: string | null;
  startSession: (sessionId: string) => void;
  setStage: (stage: OnboardingStage) => void;
  setSeededSession: (sessionId: string) => void;
  setCompletedProfile: (profileId: string) => void;
  clearSession: () => void;
  reset: () => void;
  bindUser: (userId: string | null) => void;
}

const VALID_STAGES = new Set<OnboardingStage>(['mode-select', 'flow', 'seed-copy', 'seed-verify', 'assessment', 'carta']);

// Only non-sensitive resume pointers are persisted. Question content, private
// answers, imported portraits and working estimates do not belong in localStorage.
export const useOnboardingStore = create<OnboardingStore>()(
  persist(
    set => ({
      ownerId: null,
      sessionId: null,
      stage: 'mode-select',
      profileId: null,
      seededSessionId: null,
      bindUser: ownerId =>
        set(state =>
          ownerId && state.ownerId === ownerId
            ? state
            : { ownerId, sessionId: null, stage: 'mode-select', profileId: null, seededSessionId: null },
        ),
      startSession: sessionId => set({ sessionId }),
      setStage: stage => set({ stage }),
      setSeededSession: seededSessionId => set({ seededSessionId, sessionId: seededSessionId, stage: 'seed-verify' }),
      setCompletedProfile: profileId => set({ profileId, sessionId: null, seededSessionId: null, stage: 'assessment' }),
      clearSession: () => set({ sessionId: null, seededSessionId: null }),
      reset: () => set({ sessionId: null, stage: 'mode-select', profileId: null, seededSessionId: null }),
    }),
    {
      name: 'umbra-onboarding',
      version: 2,
      migrate: value => {
        const previous = value as Partial<OnboardingStore> | null;
        const ownerId = previous?.ownerId ?? null;
        if (!ownerId) {
          return { ownerId: null, sessionId: null, stage: 'mode-select' as OnboardingStage, profileId: null, seededSessionId: null };
        }
        const stage = previous?.stage && VALID_STAGES.has(previous.stage) ? previous.stage : 'mode-select';
        return {
          ownerId,
          sessionId: previous?.sessionId ?? null,
          stage,
          profileId: previous?.profileId ?? null,
          seededSessionId: previous?.seededSessionId ?? null,
        };
      },
      partialize: ({ ownerId, sessionId, stage, profileId, seededSessionId }) => ({
        ownerId,
        sessionId,
        stage,
        profileId,
        seededSessionId,
      }),
    },
  ),
);
