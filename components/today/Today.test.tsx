import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { WorkspaceViews } from '@/components/layout/WorkspaceViews';
import { sampleAreas, sampleContext } from '@/lib/demo/interior';
import type { DevelopmentArea } from '@/types';

const plan = vi.hoisted(() => ({ areas: [] as unknown[], toggle: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }), usePathname: () => '/dashboard' }));
vi.mock('@/components/plan/useActivePlan', () => ({ useActivePlan: () => ({
  areas: plan.areas, saving: false, loading: false, loadFailed: false, error: null, retryLoad: vi.fn(), toggleMicroGoal: plan.toggle,
}) }));
import { DailyWorkspace } from './DailyWorkspace';

const activity = 'Compartir un dibujo ese sábado';
const event = (body: Record<string, unknown>) => `data: ${JSON.stringify(body)}\n\n`;

/** Ana's plan with that activity first, its steps marked or not. */
function areasWith(completed: boolean): DevelopmentArea[] {
  const [area, action] = sampleAreas().flatMap(item => item.actions.map(found => [item, found] as const)).find(([, found]) => found.title === activity)!;
  const rest = sampleAreas().map(item => ({ ...item, actions: item.actions.filter(found => found.title !== activity) }));
  return [{ ...area, id: 'first', actions: [{ ...action, microGoals: action.microGoals.map(goal => ({ ...goal, completed })) }] }, ...rest];
}

function open(areas: DevelopmentArea[]) {
  plan.areas = areas;
  const fetchMock = vi.fn(async (_url: string, _init?: RequestInit) => new Response(
    event({ type: 'start', conversationId: 'hoy' }) + event({ type: 'text', chunk: 'Empecemos.' }) + event({ type: 'done' }),
    { headers: { 'Content-Type': 'text/event-stream' } }));
  vi.stubGlobal('fetch', fetchMock);
  render(<WorkspaceViews><DailyWorkspace profile={{ firstName: 'Ana', archetype: 'sage', context: sampleContext('unreviewed') }} /></WorkspaceViews>);
  return fetchMock;
}
const input = () => screen.getByRole('textbox', { name: 'Tu mensaje' });
const today = () => within(screen.getByRole('region', { name: 'Actividad de hoy' }));

beforeEach(() => {
  vi.stubGlobal('innerWidth', 1280);
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', { configurable: true, value: vi.fn() });
});
afterEach(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView');
});

describe('the opening of Hoy', () => {
  it('proposes the current activity and sends nothing until the person chooses', async () => {
    const fetchMock = open(areasWith(false));
    expect(today().getByRole('heading', { level: 2, name: `¿Arrancamos? ${activity}` })).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
    fireEvent.click(today().getByRole('button', { name: 'Ayudame a empezar' }));
    expect(await screen.findByText('Empecemos.')).toBeInTheDocument();
    expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toMatchObject({ message: `Ayudame a empezar con esta actividad: ${activity}.`, useContext: true });
  });

  it('leaves an editable draft when it was already tried, and an empty field for another topic', () => {
    const fetchMock = open(areasWith(false));
    fireEvent.click(today().getByRole('button', { name: 'Ya lo probé' }));
    expect(input()).toHaveValue(`Probé esta actividad: ${activity}. Lo que me llamó la atención fue `);
    fireEvent.click(today().getByRole('button', { name: 'Hoy prefiero otra cosa' }));
    expect(input()).toHaveValue('');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('asks how it went once every step is marked', () => {
    // The finished activity stays on screen only because it was the one in use.
    open(areasWith(true).slice(0, 1));
    expect(today().getByRole('heading', { level: 2, name: `¿Cómo te fue? ${activity}` })).toBeInTheDocument();
    expect(today().queryByRole('button', { name: 'Ayudame a empezar' })).not.toBeInTheDocument();
    fireEvent.click(today().getByRole('button', { name: 'Contar cómo me fue' }));
    expect(input()).toHaveValue(`Probé esta actividad: ${activity}. Lo que me llamó la atención fue `);
  });

  it('does not bring the plan up when the chat may use only the message', () => {
    open(areasWith(false));
    expect(today().getByRole('checkbox', { name: sampleAreas().flatMap(area => area.actions).find(action => action.title === activity)!.microGoals[0].text })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: 'Solo mi mensaje' }));
    expect(today().getByRole('heading', { level: 2, name: '¿Qué tenés en mente?' })).toBeInTheDocument();
    // The list of activities stays in the document, closed and with no way to open it.
    for (const mention of screen.queryAllByText(new RegExp(activity))) expect(mention).not.toBeVisible();
    expect(today().queryByRole('button', { name: 'Elegir otra' })).not.toBeInTheDocument();
    expect(today().queryByRole('checkbox')).not.toBeInTheDocument();
    fireEvent.click(today().getByRole('button', { name: 'Volver a usar mi historia' }));
    expect(screen.getByRole('radio', { name: 'Con mi historia' })).toBeChecked();
    expect(today().getByRole('heading', { level: 2, name: `¿Arrancamos? ${activity}` })).toBeInTheDocument();
  });

  it('says which answers the activity came from and opens them in full', () => {
    open(areasWith(false));
    const why = today().getByRole('button', { name: /De dónde salió/ });
    expect(why).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(why);
    expect(why).toHaveAttribute('aria-expanded', 'true');
    const panel = document.getElementById(why.getAttribute('aria-controls')!)!;
    expect(panel).toBeVisible();
    for (const id of areasWith(false)[0].sources ?? []) {
      const source = sampleContext('unreviewed').sources.find(item => item.id === id)!;
      expect(panel).toHaveTextContent(source.question);
    }
  });

  it('marks a step in the saved plan, not in a copy', () => {
    open(areasWith(false));
    const [area] = areasWith(false);
    const [goal] = area.actions[0].microGoals;
    fireEvent.click(today().getByRole('checkbox', { name: goal.text }));
    expect(plan.toggle).toHaveBeenCalledWith(area.id, area.actions[0].id, goal.id);
  });
});
