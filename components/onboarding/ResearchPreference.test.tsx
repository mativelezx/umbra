import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
vi.mock('@/components/layout/LayoutShell', () => ({ LayoutShell: ({ children }: { children: ReactNode }) => <>{children}</> }));
vi.mock('@/lib/supabase/client', () => ({ createClient: () => ({ auth: { getUser: async () => ({ data: { user: { id: 'fixture-user' } } }) }, from: () => ({ select: () => ({ eq: () => ({ single: async () => ({ data: { research_opt_in: true }, error: null }) }) }) }) }) }));
import ResearchPage from '@/app/(workspace)/settings/research-opt-out/page';
afterEach(() => vi.unstubAllGlobals());
it('shows an incomplete purge and lets the user retry without restoring participation', async () => {
  const fetchMock = vi.fn()
    .mockResolvedValueOnce(Response.json({ ok: false, error: 'research_purge_failed', research_opt_in: false }, { status: 500 }))
    .mockResolvedValueOnce(Response.json({ ok: true, data: { research_opt_in: false, purged_records: 2 } }));
  vi.stubGlobal('fetch', fetchMock);
  render(<ResearchPage />);
  fireEvent.click(await screen.findByRole('button', { name: 'Dejar de participar' }));
  expect(await screen.findByText('Hoy no participás.')).toBeInTheDocument();
  expect(screen.getByRole('status')).toHaveTextContent(/no pudimos borrar/i);
  fireEvent.click(screen.getByRole('button', { name: /borrar lo que aporté antes/i }));
  await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
  expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({ research_opt_in: false, purge_existing: true });
  expect(await screen.findByText(/Borramos lo que habías aportado \(2 registros\)/)).toBeInTheDocument();
});
