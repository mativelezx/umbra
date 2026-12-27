import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const db = vi.hoisted(() => ({
  save: vi.fn(),
  fails: false,
  authenticated: true,
  planCreated: '2026-09-07T12:00:00Z',
  areas: [{ id: 'a', name: 'Atención', rationale: 'Reflexión', actions: [{ id: 'walk', title: 'Caminar', description: 'Observar una hoja.', microGoals: [{ id: 'notice', text: 'Anotar un detalle', completed: false }] }] }],
}));
vi.mock('@/components/layout/LayoutShell', () => ({ LayoutShell: ({ children }: { children: ReactNode }) => <>{children}</> }));
vi.mock('@/lib/supabase/client', () => ({ createClient: () => ({
  auth: { getUser: async () => ({ data: { user: db.authenticated ? { id: 'user-a' } : null } }) },
  from: (table: string) => {
    let updating = false;
    let minimumDate = '';
    const query = {
      select() { return query; }, eq() { return query; }, order() { return query; }, limit() { return query; },
      gte(_field: string, value: string) { minimumDate = value; return query; },
      update() { updating = true; return query; },
      maybeSingle() { return query; }, single() { return query; },
      then(resolve: (value: unknown) => unknown) {
        if (updating) return db.save().then(resolve);
        if (db.fails && table === 'development_plans') return Promise.resolve(resolve({ data:null,error:{message:'offline'} }));
        const data = table === 'psychological_profiles' ? { id: 'profile-a', updated_at: '2026-09-07T11:00:00Z' }
          : minimumDate && Date.parse(db.planCreated) < Date.parse(minimumDate) ? null
          : { id: 'plan-a', areas: db.areas, created_at: db.planCreated };
        return Promise.resolve(resolve({ data, error: null }));
      },
    };
    return query;
  },
}) }));

vi.mock('@/components/chat/ChatShell', () => ({ ChatShell: ({ activity }: { activity?: string }) => <div data-testid="chat">{activity}</div> }));
import { PlanWorkspace } from './PlanWorkspace';
import { DailyWorkspace } from '@/components/today/DailyWorkspace';
import { WorkspaceViews } from '@/components/layout/WorkspaceViews';
import { sampleContext } from '@/lib/demo/interior';

beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_DEMO_MODE', 'false');
  db.authenticated = true;
  db.fails = false;
  db.planCreated = '2026-09-07T12:00:00Z';
  db.save.mockReset().mockResolvedValue({ data: { id: 'plan-a' }, error: null });
});

async function openActivity() {
  render(<PlanWorkspace />);
  expect(await screen.findByRole('button', { name: 'Qué pasa con esto' })).toHaveAttribute('aria-expanded', 'false');
  fireEvent.click(await screen.findByRole('button', { name: /abrir caminar/i }));
  return screen.getByRole('checkbox', { name: 'Anotar un detalle' });
}

describe('plan persistence', () => {
  it('rolls the checkbox back and explains a failed save', async () => {
    db.save.mockResolvedValue({ data: null, error: { message: 'fixture save failure' } });
    const checkbox = await openActivity();
    fireEvent.click(checkbox);
    await waitFor(() => expect(checkbox).not.toBeChecked());
    expect(screen.getByRole('alert')).toHaveTextContent(/no pudimos guardar/i);
  });

  it('blocks another change while the optimistic value is being saved', async () => {
    let finish: (value: unknown) => void = () => {};
    db.save.mockImplementation(() => new Promise(resolve => { finish = resolve; }));
    const checkbox = await openActivity();
    fireEvent.click(checkbox);
    await waitFor(() => expect(checkbox).toBeDisabled());
    expect(checkbox).toBeChecked();
    finish({ data: { id: 'plan-a' }, error: null });
    await waitFor(() => expect(checkbox).toBeEnabled());
    expect(checkbox).toBeChecked();
  });

  it('treats a successful response with no owned row updated as a failed save', async () => {
    db.save.mockResolvedValue({ data: null, error: null });
    const checkbox = await openActivity();
    fireEvent.click(checkbox);
    await waitFor(() => expect(checkbox).not.toBeChecked());
    expect(screen.getByRole('alert')).toHaveTextContent(/no pudimos guardar/i);
  });

  it('offers generation instead of displaying a plan from before reanalysis', async () => {
    db.planCreated = '2026-09-06T12:00:00Z';
    render(<PlanWorkspace />);
    expect(await screen.findByRole('button', { name: 'Preparar mis actividades' })).toBeEnabled();
    expect(screen.queryByRole('button', { name: /abrir caminar/i })).not.toBeInTheDocument();
  });
});

const profile = { firstName: 'Ana', archetype: 'sage' as const };

describe('Hoy and the plan use the same saved steps', () => {
  it('rolls a rejected daily check back and does not replace the active plan', async () => {
    db.save.mockResolvedValue({ data:null, error:{message:'failed'} });
    render(<DailyWorkspace profile={profile} />);
    const check = await screen.findByRole('checkbox', {name:'Anotar un detalle'});
    expect(screen.getByTestId('chat')).toHaveTextContent('Caminar');
    fireEvent.click(check);
    expect(check).toBeChecked();
    expect(await screen.findByRole('alert')).toHaveTextContent(/no pudimos guardar/i);
    expect(check).not.toBeChecked();
    expect(screen.getByTestId('chat')).toHaveTextContent('Caminar');
    expect(db.save).toHaveBeenCalledOnce();
  });

  it('offers a retry, never generation or a substitute plan, when loading fails', async () => {
    db.fails = true;
    render(<DailyWorkspace profile={profile} />);
    expect(await screen.findByRole('alert')).toHaveTextContent(/no pudimos cargar/i);
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    db.fails = false;
    fireEvent.click(screen.getByRole('button',{name:'Volver a cargar'}));
    expect(await screen.findByRole('checkbox', {name:'Anotar un detalle'})).not.toBeChecked();
    expect(db.save).not.toHaveBeenCalled();
  });

  it('scopes unsaved practice to the current profile version and drops withdrawn suggestions', async () => {
    db.planCreated = '2026-09-06T12:00:00Z';
    const first = sampleContext('unreviewed');
    const later = { ...sampleContext('dismissed'), updatedAt:'2026-12-13T23:15:00.000Z' };
    const show = (key: string, context: typeof first) =>
      <WorkspaceViews><DailyWorkspace key={key} profile={{...profile,context}} /></WorkspaceViews>;
    const view = render(show('one', first));
    const check = await screen.findByRole('checkbox', {name:'Elegí cuándo probarlo.'});
    fireEvent.click(check);
    expect(check).toBeChecked();
    view.rerender(show('two', first));
    expect(await screen.findByRole('checkbox', {name:'Elegí cuándo probarlo.'})).toBeChecked();
    view.rerender(show('three', later));
    expect(await screen.findByRole('checkbox', {name:/Nombrá las dos opciones/})).not.toBeChecked();
    expect(screen.queryByText('Elegí cuándo probarlo.')).not.toBeInTheDocument();
    expect(db.save).not.toHaveBeenCalled();
  });
});
