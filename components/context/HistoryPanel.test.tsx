import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { sampleContext } from '@/lib/demo/interior';
import { HistoryPanel } from './HistoryPanel';

const context = sampleContext('unreviewed');
const topics = () => within(screen.getByRole('list', { name: 'Respuestas disponibles' })).getAllByRole('listitem')
  .map(item => item.querySelector('span')!.textContent!);

describe('what the assistant can read', () => {
  it('follows the order of the interview until a reply uses something', () => {
    render(<HistoryPanel context={context} enabled cited={[]} onEnable={vi.fn()} />);
    expect(topics().slice(0, 3)).toEqual(['Deseos', 'Energía', 'Identidad']);
  });

  it('puts what the reply used first, so that it is in sight on a low screen', () => {
    render(<HistoryPanel context={context} enabled cited={['R8', 'R3']} onEnable={vi.fn()} />);
    expect(topics().slice(0, 4)).toEqual([
      'Identidad, usada en la última respuesta', 'Cambios, usada en la última respuesta', 'Deseos', 'Energía',
    ]);
    const before = context.sources.length;
    expect(new Set(topics()).size).toBe(before);
  });
});
