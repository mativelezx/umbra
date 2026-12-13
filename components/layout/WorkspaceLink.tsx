'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { createContext, useContext, type ComponentProps } from 'react';

// The public example is a single page. Its sections are local anchors,
// never authenticated routes. A fragment cannot opt a private page into it.
const ExamplePath = createContext<string | null>(null);
export const ExamplePathProvider = ExamplePath.Provider;

export function useExamplePath() {
  return useContext(ExamplePath);
}

export function useWorkspacePath() {
  const path = usePathname();
  return useExamplePath() ?? path;
}

export function WorkspaceLink({ href, prefetch, ...props }: Omit<ComponentProps<typeof Link>, 'href'> & { href: string }) {
  const example = useExamplePath();
  if (example) return <a {...props} href={`#${href.slice(1)}`} />;
  return <Link {...props} prefetch={prefetch} href={href} />;
}
