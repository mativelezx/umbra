import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { useOnboardingStore } from '@/lib/store/onboarding-store';
import { exampleTurns, episodes } from '@/lib/demo/context-case';
import { DynamicFlow } from './DynamicFlow';

const originalScroll = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollIntoView');

afterEach(() => {
  if (originalScroll) Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', originalScroll);
  else Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView');
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  useOnboardingStore.getState().bindUser(null);
});

it('reviews the current episode before comparing, then drops the reminder on an account change', async () => {
  Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', { configurable: true, value: vi.fn() });
  vi.stubEnv('NEXT_PUBLIC_DEMO_MODE', 'false');
  const turns = exampleTurns(['1', 'action', '75', 'roles']);
  const api = vi.fn();
  for (const [i, turn] of turns.entries()) {
    api.mockResolvedValueOnce(Response.json({ ok: true, data: {
      sessionId: 'example-session', turnNumber: i + 1, maxTurns: 8, done: false,
      turn: { ...turn, answer: null },
    } }));
  }
  vi.stubGlobal('fetch', api);
  useOnboardingStore.getState().bindUser('owner');
  const { unmount } = render(<DynamicFlow onComplete={vi.fn()} />);
  const opening = await screen.findByRole('textbox');
  fireEvent.change(opening, { target: { value: episodes[1].text } });
  fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
  fireEvent.click(await screen.findByText('Volver a leer la primera situación'));
  expect(screen.getByText(episodes[1].text)).toBeVisible();
  fireEvent.click(screen.getByRole('radio', { name: 'Algo distinto' }));
  fireEvent.click(screen.getByRole('radio', { name: 'Parecido' }));
  fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
  expect(await screen.findByRole('slider')).toBeVisible();
  expect(JSON.parse(api.mock.calls[2][1].body).previousAnswer.selectedIds).toEqual(['action']);
  fireEvent.click(screen.getByRole('button', { name: 'Elegir el punto medio' }));
  expect(screen.getByRole('slider')).toHaveAttribute('aria-valuetext', 'Un margen parecido');
  expect(localStorage.getItem('umbra-onboarding')).not.toContain('diapositivas');
  act(() => useOnboardingStore.getState().bindUser('second-user'));
  expect(screen.queryByText(episodes[1].text)).not.toBeInTheDocument();
  expect(useOnboardingStore.getState().sessionId).toBeNull();
  unmount();
});
