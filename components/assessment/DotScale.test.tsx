import { render } from '@testing-library/react';
import { expect, it } from 'vitest';
import { DotScale } from './DotScale';

const places = (container: HTMLElement) => Array.from(container.querySelectorAll('i'), dot =>
  [Number(dot.style.getPropertyValue('--x')), Number(dot.style.getPropertyValue('--y'))]);

it('draws one dot per answer, piled up where answers repeat', () => {
  const { container } = render(<DotScale values={[4, 4, 2, 4, 1, 2]} />);
  expect(places(container)).toEqual([[4, 0], [4, 1], [2, 0], [4, 2], [1, 0], [2, 1]]);
  expect(container.querySelectorAll('small')).toHaveLength(5);
  // The sum beside it says the same in words, so the drawing stays silent.
  expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
});

it('leaves the answer that moves on top of its pile', () => {
  const { container } = render(<DotScale values={[4, 4, 4, 4]} mark={0} />);
  expect(places(container)).toEqual([[4, 3], [4, 0], [4, 1], [4, 2]]);
  expect(container.querySelectorAll('[data-mark]')).toHaveLength(1);
});
