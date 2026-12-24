import { render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { InsideLink } from './InsideLink';

vi.mock('next/navigation', () => ({ usePathname: () => '/dashboard/perfil' }));
afterEach(() => vi.unstubAllGlobals());

it('opens the same screen beside the panel', () => {
  render(<InsideLink />);
  expect(screen.getByRole('link', { name: 'Ver quién hace cada trabajo' })).toHaveAttribute('href', '/por-dentro?ver=/dashboard/perfil');
});

it('goes away once the screen is already beside the panel', () => {
  vi.stubGlobal('top', {});
  render(<InsideLink />);
  expect(screen.queryByRole('link')).not.toBeInTheDocument();
});
