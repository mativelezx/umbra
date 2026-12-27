import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { AccountOptions } from '@/components/account/AccountOptions';
import { useOnboardingStore } from '@/lib/store/onboarding-store';
import { Companion, CompanionPicker } from './Companion';
it('lets the person choose the decoration independently of any answers, and forgets it when the demonstration starts over', async () => {
  const view = render(<><Companion /><CompanionPicker /></>);
  fireEvent.click(screen.getByRole('radio', {name: 'Carpincho'}));
  expect(view.container.firstChild).toHaveAttribute('data-animal', '2');
  view.unmount();
  // The row to start over is only drawn when the server says so.
  const options = render(<AccountOptions />);
  expect(screen.getByRole('radio', {name:'Carpincho'})).toBeChecked();
  expect(screen.queryByRole('button', {name:/Empezar de nuevo/, hidden:true})).toBeNull();
  options.unmount();

  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', { configurable: true, value(this: HTMLDialogElement) { this.open = true; } });
  const send = vi.fn().mockResolvedValueOnce(Response.json({ ok: false }, { status: 500 })).mockResolvedValue(Response.json({ ok: true }));
  vi.stubGlobal('fetch', send);
  useOnboardingStore.setState({ ownerId: 'owner', sessionId: 'old-session' });
  localStorage.setItem('another-site', 'stays');
  render(<AccountOptions restart />);
  fireEvent.click(screen.getByRole('button', {name:/^Empezar de nuevo/}));
  expect(screen.getByRole('dialog', {name:'¿Empezar de nuevo?'})).toHaveTextContent('Se borran tu entrevista, tu cuestionario, tu lectura, tus charlas y tus actividades. Tu cuenta y tu contraseña quedan.');
  expect(send).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', {name:'Borrar y empezar de nuevo'}));
  expect(await screen.findByRole('alert')).toHaveTextContent('Probá de nuevo');
  expect(sessionStorage.getItem('umbra:ilustracion:v1')).toBe('2');
  fireEvent.click(screen.getByRole('button', {name:'Borrar y empezar de nuevo'}));
  await waitFor(() => expect(sessionStorage.getItem('umbra:ilustracion:v1')).toBeNull());
  expect(send).toHaveBeenLastCalledWith('/api/account/restart', { method: 'POST' });
  expect([localStorage.getItem('umbra-onboarding'), useOnboardingStore.getState().sessionId]).toEqual([null, null]);
  expect(localStorage.getItem('another-site')).toBe('stays');
  localStorage.clear();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal');
});
