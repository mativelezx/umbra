'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface OnboardingStore {
  ownerId: string | null;
  sessionId: string | null;
  startSession: (sessionId: string) => void;
  reset: () => void;
  bindUser: (userId: string | null) => void;
}

// Only the resume pointer is persisted. Question content, private answers,
// imported portraits and working estimates do not belong in localStorage.
export const useOnboardingStore = create<OnboardingStore>()(
  persist(
    set => ({
      ownerId: null,
      sessionId: null,
      bindUser: ownerId => set(state => ownerId && state.ownerId === ownerId ? state : { ownerId, sessionId: null }),
      startSession: sessionId => set({ sessionId }),
      reset: () => set({ sessionId: null }),
    }),
    {
      name: 'umbra-onboarding',
      version: 1,
      migrate: value => {
        const previous = value as Partial<OnboardingStore> | null;
        return {
          ownerId: previous?.ownerId ?? null,
          sessionId: previous?.ownerId ? previous.sessionId ?? null : null,
        };
      },
      partialize: ({ ownerId, sessionId }) => ({ ownerId, sessionId }),
    },
  ),
);
