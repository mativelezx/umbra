import { afterEach, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { SeedFromChatgptFlow } from './SeedFromChatgptFlow';

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

it('keeps a pasted demo text local and labels the example', async () => {
  vi.stubEnv('NEXT_PUBLIC_DEMO_MODE', 'true');
  const fetchMock = vi.fn().mockResolvedValue({ ok: false, json: async () => ({ error: 'test' }) });
  vi.stubGlobal('fetch', fetchMock);
  const onSeeded = vi.fn();
  render(<SeedFromChatgptFlow onBack={vi.fn()} onSeeded={onSeeded} />);
  fireEvent.click(screen.getByRole('button', { name: /ya lo pegué/i }));
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Una respuesta ficticia para probar este recorrido. '.repeat(10) } });
  fireEvent.click(screen.getByRole('button', { name: /continuar con/i }));
  await waitFor(() => expect(onSeeded).toHaveBeenCalledWith('demo-session'));
  expect(fetchMock).not.toHaveBeenCalled();
  expect(screen.getByText(/ejemplo local.*no se envía/i)).toBeVisible();
});

const send = async (body: object, status: number) => {
  vi.stubEnv('NEXT_PUBLIC_DEMO_MODE', 'false');
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ ok: false, ...body }, { status })));
  render(<SeedFromChatgptFlow onBack={vi.fn()} onSeeded={vi.fn()} />);
  fireEvent.click(screen.getByRole('button', { name: /ya lo pegué/i }));
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Una respuesta ficticia para probar este recorrido. '.repeat(10) } });
  fireEvent.click(screen.getByRole('button', { name: /continuar con/i }));
  return screen.findByRole('alert');
};

it('shows who to call when the review stops the import', async () => {
  expect(await send({ error: 'crisis', severity: 'high' }, 422)).toHaveTextContent('llamá a uno de estos servicios');
  const phones = screen.getAllByRole('list', { name: 'Recursos de apoyo en Argentina' })[0];
  expect(phones.querySelectorAll('a[href^="tel:"]').length).toBeGreaterThan(1);
});

it('says the session ended instead of blaming the connection', async () => {
  expect(await send({ error: 'session_expired' }, 401)).toHaveTextContent('Tu sesión venció');
  expect(screen.getByRole('textbox')).toHaveValue('Una respuesta ficticia para probar este recorrido. '.repeat(10));
});
