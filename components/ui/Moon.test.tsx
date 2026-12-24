import { render } from '@testing-library/react';
import { expect, it } from 'vitest';
import { Moon } from './Moon';

const fill = (part: number) => render(<Moon part={part} />).container.querySelector('path')?.getAttribute('d');

it('is empty at none, full at all and never writes a figure', () => {
  expect(fill(0)).toBeUndefined();
  expect(fill(-1)).toBeUndefined();
  expect(fill(1)).toBe(fill(3));
  const { container } = render(<Moon part={.4} />);
  expect(container).toHaveTextContent(/^$/);
  expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
});

it('turns its inner edge at one half', () => {
  // Same bulge on both sides of the half, drawn the other way round.
  expect(fill(.25)).toMatch(/A4\.5 9 0 0 0 12 3$/);
  expect(fill(.75)).toMatch(/A4\.5 9 0 0 1 12 3$/);
});
