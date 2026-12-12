'use client';

import { createContext, useContext, useRef, useState, type ReactNode } from 'react';

// Only visual preferences. Neither answers nor generated text go into this store.
// Leaving the authenticated route group discards it, including on sign-out.
interface Views {
  chapter: number;
  tab: number;
  large: boolean;
  continuous: boolean;
  compact: boolean;
}
const ViewContext = createContext<Partial<Views> | null>(null);

export function WorkspaceViews({ children }: { children: ReactNode }) {
  const memory = useRef<Partial<Views>>({});
  return <ViewContext.Provider value={memory.current}>{children}</ViewContext.Provider>;
}

export function useViewPreference<Key extends keyof Views>(key: Key, fallback: Views[Key]) {
  const memory = useContext(ViewContext);
  const [value, setValue] = useState<Views[Key]>(() => memory?.[key] ?? fallback);
  function update(next: Views[Key]) {
    if (memory) memory[key] = next;
    setValue(next);
  }
  return [value, update] as const;
}
