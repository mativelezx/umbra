import { render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { DynamicFlow } from './DynamicFlow';
import { useOnboardingStore } from '@/lib/store/onboarding-store';

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

it('offers the way back in when the session ended, not another try', async () => {
  vi.stubEnv('NEXT_PUBLIC_DEMO_MODE', 'false');
  useOnboardingStore.getState().bindUser('fixture-a');
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ ok: false, error: 'session_expired' }, { status: 401 })));
  render(<DynamicFlow onComplete={vi.fn()} />);
  expect(await screen.findByRole('alert')).toHaveTextContent('Tu sesión venció');
  expect(screen.getByRole('link', { name: 'Volver a entrar' })).toHaveAttribute('href', '/login?redirectedFrom=/onboarding');
  expect(screen.queryByRole('button', { name: 'Reintentar' })).not.toBeInTheDocument();
});
