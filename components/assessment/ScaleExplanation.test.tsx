import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { bfi2sContributions, BFI2S_DOMAINS } from '@/lib/assessment/bfi2s';
import { ResponseGroup } from './ResponseGroup';
import { ScaleExplanation } from './ScaleExplanation';
import { meanResult } from './meanText';

describe('read the key at your own pace', () => {
  it.each([1, 2, 3, 4, 5])('maps choice %i to the opposite end of the displayed scale', value => {
    const entry = bfi2sContributions(Array(30).fill(value), 'conscientiousness')[3];
    const { container } = render(<ScaleExplanation entry={entry} />);
    const explanation = screen.getByText(/Por qué aparece dos veces/).parentElement!;
    expect(explanation).not.toHaveAttribute('open');
    fireEvent.click(within(explanation).getByText(/Por qué aparece dos veces/));
    expect(explanation).toHaveAttribute('open');
    const active = Array.from(container.querySelectorAll('[data-active]')).map(s => Number(s.textContent));
    expect(active).toEqual([value, 6 - value]);
    const line = container.querySelector('line')!;
    expect(line).toHaveAttribute('x1', (value * 20 - 10) + '%');
    expect(line).toHaveAttribute('x2', ((6 - value) * 20 - 10) + '%');
    expect(explanation).toHaveTextContent('La frase aporta ' + (6 - value));
  });
  it.each(BFI2S_DOMAINS)('uses an actual inverted answer for $label only after the calculation is opened', ({key}) => {
    const values = Array.from({ length: 30 }, (_, i) => 1 + i % 5);
    const { container } = render(<ResponseGroup domain={key} answers={values} />);
    fireEvent.click(container.querySelector('summary')!);
    expect(screen.queryByText(/Por qué aparece dos veces/)).toBeNull();
    const reversed = bfi2sContributions(values, key).filter(s => s.inverted);
    fireEvent.click(screen.getByRole('button', {name:'Ver el cálculo'}));
    const panel = container.querySelector('[data-scale-explanation]')!;
    fireEvent.click(panel.querySelector('summary')!);
    for (const item of reversed) {
      fireEvent.click(screen.getByRole('button', {name: new RegExp('^' + item.number + '\\. ')}));
      expect(panel).toHaveTextContent('Frase ' + item.number + ' ·');
      expect(panel).toHaveTextContent('La frase aporta ' + item.contribution);
    }
    fireEvent.click(screen.getByRole('button', { name:'Ocultar cálculo' }));
    expect(container.querySelector('[data-scale-explanation]')).toBeNull();
  });
  it('distinguishes an exact mean from a rounded value at every possible total', () => {
    for (let n = 6; n <= 30; n++) {
      const result = meanResult(n, 6);
      expect(result.startsWith('=')).toEqual(n % 3 === 0);
      expect(result).toMatch(/^[=≈] [1-5],[0-9]{2}$/);
    }
  });
});
