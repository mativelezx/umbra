import { render, screen, fireEvent } from '@testing-library/react';
import { expect, it } from 'vitest';
import { Companion, CompanionPicker } from './Companion';
it('lets the person choose the decoration independently of any answers', () => {
  const view = render(<><Companion /><CompanionPicker /></>);
  fireEvent.click(screen.getByRole('radio', {name: 'Carpincho'}));
  expect(view.container.firstChild).toHaveAttribute('data-animal', '2');
  view.unmount();
  render(<CompanionPicker />);
  expect(screen.getByRole('radio', {name:'Carpincho'})).toBeChecked();
  sessionStorage.clear();
});
