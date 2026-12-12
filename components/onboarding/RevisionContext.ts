'use client';

import { createContext, useContext } from 'react';
import type { OnboardingAnswer } from '@/types';

/** Scoped to the mounted card. Reopening a question must never suggest
 * somebody else's answer or carry a draft over to the following card. */
export const RevisionContext = createContext<OnboardingAnswer | null>(null);
export function useRevision(questionId: string) {
  const revision = useContext(RevisionContext);
  return revision?.questionId === questionId ? revision : null;
}
