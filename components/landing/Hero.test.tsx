import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Hero } from './Hero';
import { Steps } from './Steps';

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
const motion = (allowed: boolean) => vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('no-preference') ? allowed : !allowed }));

describe('the same question on the landing', () => {
  it('changes the answer and names what each one used', () => {
    motion(false);
    const { container } = render(<Hero />);
    const example = within(screen.getByRole('region', { name: 'Ejemplo con y sin tu historia' }));
    const history = screen.getByRole('switch', { name: 'Usar tu historia' });
    expect(history).toBeChecked();
    expect(example.getByText(/el sábado dibujás fachadas con tu amiga/)).toBeInTheDocument();
    expect(example.getByText('Identidad')).toBeInTheDocument();
    expect(example.getByText('Cambios')).toBeInTheDocument();

    fireEvent.click(history);
    expect(history).not.toBeChecked();
    expect(container.querySelector('section')).toHaveAttribute('data-history', 'false');
    expect(example.getByText('Usó solo tu mensaje')).toBeInTheDocument();
    expect(example.queryByText(/tu amiga/)).not.toBeInTheDocument();
    expect(example.queryByText('Identidad')).not.toBeInTheDocument();
    // One question for both answers: only the setting changed.
    expect(example.getAllByText('Quiero retomar el dibujo este sábado. ¿Por dónde empiezo?')).toHaveLength(1);

    fireEvent.click(history);
    expect(history).toBeChecked();
    expect(example.getByText(/el sábado dibujás fachadas con tu amiga/)).toBeInTheDocument();
  });

  it('moves the light once and stops, or not at all with reduced motion', () => {
    vi.useFakeTimers();
    motion(true);
    const first = render(<Hero />);
    const hero = () => first.container.querySelector('section');
    expect(hero()).not.toHaveAttribute('data-moving');
    fireEvent.click(screen.getByRole('switch'));
    expect(hero()).toHaveAttribute('data-moving', 'true');
    act(() => { vi.advanceTimersByTime(1100); });
    expect(hero()).not.toHaveAttribute('data-moving');
    first.unmount();

    motion(false);
    const calm = render(<Hero />);
    fireEvent.click(screen.getByRole('switch'));
    expect(calm.container.querySelector('section')).not.toHaveAttribute('data-moving');
    expect(calm.container.querySelector('section')).toHaveAttribute('data-history', 'false');
  });
});

it('lets a visitor try the three verdicts and take them back', () => {
  render(<Steps proposal="Una prueba chica." />);
  expect(screen.getByText('Una prueba chica.')).toBeInTheDocument();
  const status = screen.getByRole('status');
  expect(status).toHaveTextContent('Tocá una y mirá qué cambia.');
  fireEvent.click(screen.getByRole('button', { name: 'No me representa' }));
  expect(status).toHaveTextContent('La entrevista sale del chat y de las próximas propuestas.');
  fireEvent.click(screen.getByRole('button', { name: 'Me sirve' }));
  expect(screen.getByRole('button', { name: 'No me representa' })).toHaveAttribute('aria-pressed', 'false');
  expect(status).toHaveTextContent('ayudarte a probarla');
  fireEvent.click(screen.getByRole('button', { name: 'Me sirve' }));
  expect(status).toHaveTextContent('Tocá una y mirá qué cambia.');
});
