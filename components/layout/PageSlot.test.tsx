import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';

const layouts = (dir: string): string[] => readdirSync(dir).flatMap((name) => {
  const path = join(dir, name);
  if (statSync(path).isDirectory()) return layouts(path);
  return name === 'layout.tsx' ? [path] : [];
});
const frames = [...layouts('app'), 'components/layout/LayoutShell.tsx', 'components/layout/WorkspaceTransition.tsx', 'components/account/AccountLayout.tsx'];

it('never gives a page straight to an element, so React does not count a box twice', () => {
  expect(frames).toContain(join('app', 'layout.tsx'));
  const direct = frames.filter((path) => /<[a-z][^>]*>\s*\{children\}/.test(readFileSync(path, 'utf8')));
  expect(direct).toEqual([]);
});

it('exists in the browser, where the page can arrive late', () => {
  expect(readFileSync('components/layout/PageSlot.tsx', 'utf8')).toMatch(/^'use client';/);
});
