'use client';

import { createContext, useCallback, useContext, useRef, useState, type ReactNode, type MutableRefObject } from 'react';

// Leaving this route group discards workspace state, including at sign-out.
interface Views {
  chapter: number;
  tab: number;
  large: boolean;
  continuous: boolean;
  compact: boolean;
  night: boolean;
  activityGroup: number;
  activityTopic: string | null;
  currentActivity: string | null;
  visitSteps: { scope: string; done: string[] } | null;
  historyFolded: boolean;
  activeConversation: string | null;
  chatMode: 'mirror' | 'guide' | 'challenge';
  chatContext: boolean;
}

type Preferences = Partial<Views>;
const ViewContext = createContext<{ values: Preferences; set: (next: Preferences) => void } | null>(null);
type Draft = { scope: string; value: string } | null;
const Composer = createContext<MutableRefObject<Draft> | null>(null);

export function WorkspaceViews({ children }: { children: ReactNode }) {
  const [values, setValues] = useState<Preferences>({});
  const draft = useRef<Draft>(null);
  const set = useCallback((next: Preferences) => setValues(current => ({ ...current, ...next })), []);
  return <Composer.Provider value={draft}>
    <ViewContext.Provider value={{ values, set }}>{children}</ViewContext.Provider>
  </Composer.Provider>;
}

/** One unsent message can travel between Hoy and Chat. Do not put its
 * contents in navigation, analytics, browser storage or a history entry. */
export function useWorkspaceDraft() {
  const local = useRef<Draft>(null);
  return useContext(Composer) ?? local;
}

export function useViewPreference<Key extends keyof Views>(key: Key, fallback: Views[Key]) {
  const memory = useContext(ViewContext);
  const [local, setLocal] = useState<Views[Key]>(fallback);
  const value = memory?.values[key] ?? local;
  const set = memory?.set;
  const update = useCallback((next: Views[Key]) => {
    if (set) set({ [key]: next });
    else setLocal(next);
  }, [key, set]);
  return [value, update] as const;
}
