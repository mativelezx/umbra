import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { QuickPromptChips } from './QuickPromptChips';
import { sampleContext } from '@/lib/demo/interior';
import { DEMO_BIG_FIVE, DEMO_JUNG_FUNCTIONS } from '@/lib/demo/seed';
import type { PersonalContext } from '@/types';

const start = (context?: PersonalContext) => {
  cleanup();
  const onPick = vi.fn();
  render(<QuickPromptChips profile={{ firstName: null, archetype: 'sage', bigFive: DEMO_BIG_FIVE, jungFunctions: DEMO_JUNG_FUNCTIONS, context }} onPick={onPick} />);
  const buttons = screen.getAllByRole('button');
  for (const button of buttons) fireEvent.click(button);
  expect(onPick).toHaveBeenCalledTimes(buttons.length);
  return { names: buttons.map(button => button.textContent), drafts: onPick.mock.calls.map(([text]) => text as string) };
};

it('offers concrete drafts without injecting scores or claiming measured Jung weaknesses', () => {
  const { names, drafts } = start();
  expect(names).toEqual(['Una decisión pendiente', 'Algo que repito', 'Una actividad para hoy']);
  for (const draft of drafts) expect(draft).not.toMatch(/\b(?:Ni|Ti|Se|Fe)\b|\/100|función dominante|más débil|integrar.*sombra/);
});

it('adapts to what the person left standing in their interview', () => {
  expect(start(sampleContext('unreviewed')).names).toEqual(['Una decisión pendiente', 'Una actividad para hoy', 'Revisar mi entrevista']);
  expect(start(sampleContext('known')).names).toEqual(['Buscar una excepción', 'Algo que repito', 'Una actividad para hoy']);
  const context = sampleContext('unreviewed');
  expect(start({ ...context, reflection: { ...context.reflection!, kind: 'observation' } }).names).toContain('Elegir qué observar');
  // Without answers there is nothing an activity could stand on.
  expect(start({ ...context, reflection: null, sources: [] }).names).toEqual(['Una decisión pendiente', 'Algo que repito']);
});
