'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';

// Presentation only. The illustrated plate and the reader share a chapter.
// Leaving this route group discards the preferences, including at sign-out.
interface Views {
  chapter: number;
  tab: number;
  large: boolean;
  continuous: boolean;
  compact: boolean;
  night: boolean;
  activityGroup: number;
}

type Preferences = Partial<Views>;
const ViewContext = createContext<{ values: Preferences; set: (next: Preferences) => void } | null>(null);

export function WorkspaceViews({ children }: { children: ReactNode }) {
  const [values, setValues] = useState<Preferences>({});
  const set = (next: Preferences) => setValues(current => ({ ...current, ...next }));
  return <ViewContext.Provider value={{ values, set }}>{children}</ViewContext.Provider>;
}

export function useViewPreference<Key extends keyof Views>(key: Key, fallback: Views[Key]) {
  const memory = useContext(ViewContext);
  const [local, setLocal] = useState<Views[Key]>(fallback);
  const value = memory?.values[key] ?? local;
  function update(next: Views[Key]) {
    if (memory) memory.set({ [key]: next });
    else setLocal(next);
  }
  return [value, update] as const;
}
