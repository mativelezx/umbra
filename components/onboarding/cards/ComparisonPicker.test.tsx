import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { QuestionCard } from '../QuestionCard';
import { comparison } from '@/lib/onboarding/contrast';
import { exampleTurns } from '@/lib/demo/context-case';

it.each([
  ['Algo parecido', 'Parecido', 'neither'], ['Algo parecido', 'Distinto', 'result'],
  ['Algo distinto', 'Parecido', 'action'], ['Algo distinto', 'Distinto', 'both'],
])('confirms two separate choices before submitting %s / %s', (first, second, choice) => {
  const submit = vi.fn();
  render(<QuestionCard question={comparison} onSubmit={submit} submitting={false} />);
  const next = screen.getByRole('button', { name: 'Continuar' });
  expect(next).toBeDisabled();
  fireEvent.click(screen.getByRole('radio', { name: first }));
  expect(next).toBeDisabled();
  fireEvent.click(screen.getByRole('radio', { name: second }));
  expect(next).toBeEnabled();
  expect(screen.getByText(comparison.options.find(o => o.id === choice)!.label)).toBeVisible();
  fireEvent.click(next);
  expect(submit).toHaveBeenCalledWith(expect.objectContaining({ type: 'multi_choice', selectedIds: [choice], questionId: comparison.id }));
});

it('restores a saved choice, clears both controls when there is no comparison, and accepts the user’s own words', () => {
  const submit = vi.fn();
  const saved = exampleTurns(['1','action'])[1].answer;
  render(<QuestionCard question={comparison} onSubmit={submit} submitting={false} revision={saved} />);
  expect(screen.getByRole('radio', { name: 'Algo distinto' })).toBeChecked();
  expect(screen.getByRole('radio', { name: 'Parecido' })).toBeChecked();
  fireEvent.click(screen.getByRole('button', { name: /No tengo otra ocasión/ }));
  expect(screen.queryAllByRole('radio', { checked: true })).toHaveLength(0);
  fireEvent.click(screen.getByRole('button', { name: 'Agregar contexto' }));
  const text = 'No estoy seguro de poder compararlas de esta forma.';
  fireEvent.change(screen.getByRole('textbox'), { target: { value: text } });
  fireEvent.click(screen.getByRole('checkbox'));
  fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
  expect(submit).toHaveBeenCalledWith(expect.objectContaining({ type: 'open_text', text }));
  expect(submit.mock.calls[0][0]).not.toHaveProperty('selectedIds');
});
