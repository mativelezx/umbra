import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { sampleContext } from '@/lib/demo/interior';
import { IdeaSpread } from './IdeaSpread';

const context = sampleContext('unreviewed');
const reflection = context.reflection!;

describe('an idea and the answers behind it', () => {
  it('shows what the person said beside the question it led to', () => {
    render(<IdeaSpread context={context} onReview={vi.fn()} />);
    const spread = screen.getByRole('region', { name: reflection.question });
    const said = within(spread).getByRole('list', { name: 'Respuestas usadas en esta idea' });
    expect(within(said).getAllByRole('listitem')).toHaveLength(reflection.sources.length);
    for (const name of ['Deseos', 'Tiempo']) expect(within(said).getByText(name)).toBeInTheDocument();
    expect(spread).toHaveTextContent('No interviene la IA ni mide un rasgo.');
    // Another explanation is always one tap away.
    fireEvent.click(within(spread).getByText('Otra posibilidad'));
    expect(within(spread).getByText(reflection.alternative!)).toBeVisible();
  });

  it('reports each verdict and takes the same one back', () => {
    const onReview = vi.fn();
    const view = render(<IdeaSpread context={context} onReview={onReview} />);
    for (const [name, value] of [['Me sirve', 'explore'], ['Ya lo sabía', 'known'], ['No me representa', 'dismissed']] as const) {
      fireEvent.click(screen.getByRole('button', { name }));
      expect(onReview).toHaveBeenLastCalledWith(value);
    }
    view.rerender(<IdeaSpread context={sampleContext('explore')} onReview={onReview} />);
    expect(screen.getByRole('button', { name: 'Me sirve' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Me sirve' }));
    expect(onReview).toHaveBeenLastCalledWith('unreviewed');
  });

  it('leaves neither the idea nor the answers on screen after a no, and can bring them back', () => {
    const onReview = vi.fn();
    const outside = sampleContext('dismissed');
    const { container } = render(<IdeaSpread context={outside} onReview={onReview} />);
    expect(screen.getByRole('heading', { name: 'Dejamos esta idea afuera.' })).toBeVisible();
    expect(container).not.toHaveTextContent(reflection.question);
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Volver a incluir la entrevista' }));
    expect(onReview).toHaveBeenCalledWith('unreviewed');
  });

  it('blocks the three verdicts while one is being saved', () => {
    render(<IdeaSpread context={context} onReview={vi.fn()} busy error="No pudimos guardar el cambio." />);
    for (const name of ['Me sirve', 'Ya lo sabía', 'No me representa']) expect(screen.getByRole('button', { name })).toBeDisabled();
    expect(screen.getByRole('alert')).toHaveTextContent('No pudimos guardar el cambio.');
  });
});
