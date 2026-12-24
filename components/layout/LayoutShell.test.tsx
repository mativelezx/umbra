import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

const route = vi.hoisted(() => ({ path: '/dashboard' }));
vi.mock('next/navigation', () => ({ usePathname: () => route.path, useRouter: () => ({ push: vi.fn(), prefetch: vi.fn() }) }));
vi.mock('@/lib/providers/auth-context', () => ({ useAuth: () => ({ profile: { full_name: 'Ana' }, signOut: vi.fn() }) }));
import { LayoutShell } from './LayoutShell';

it('keeps the ways to the other screens at hand, except during the questionnaire', () => {
  const view = render(<LayoutShell><p>Contenido</p></LayoutShell>);
  expect(screen.getAllByRole('navigation').length).toBeGreaterThan(0);
  expect(screen.getByRole('main')).toHaveTextContent('Contenido');
  view.unmount();
  route.path = '/assessment';
  render(<LayoutShell><p>Contenido</p></LayoutShell>);
  expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  expect(screen.getByText('Contenido')).toBeVisible();
});
