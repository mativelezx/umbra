import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { sampleContext } from '@/lib/demo/interior';
import { portraitTopics } from '@/lib/onboarding/portrait';
import { InterviewAnswers } from './InterviewAnswers';

// jsdom draws the window but cannot open it.
beforeEach(() => {
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', { configurable: true, value(this: HTMLDialogElement) { this.open = true; } });
  Object.defineProperty(HTMLDialogElement.prototype, 'close', { configurable: true, value(this: HTMLDialogElement) { this.open = false; } });
});
afterEach(() => {
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal');
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'close');
});
const context = sampleContext('unreviewed');
const cards = () => within(screen.getByRole('group', { name: 'Respuestas de la entrevista' })).getAllByRole('button');

describe('the answers of an interview', () => {
  it('shows the eight by topic and marks the ones behind the current idea', () => {
    render(<InterviewAnswers context={context} />);
    expect(screen.getByRole('heading', { name: 'Tus 8 respuestas' })).toBeVisible();
    cards().forEach((card, i) => expect(card).toHaveTextContent(portraitTopics[i].title));
    const marked = cards().filter(card => card.textContent!.includes('En esta idea'));
    expect(marked).toHaveLength(context.reflection!.sources.length);
  });

  it('opens the complete answer and walks through the rest in both directions', () => {
    render(<InterviewAnswers context={context} />);
    fireEvent.click(cards()[2]);
    const reader = within(screen.getByRole('dialog', { name: 'Mis respuestas' }));
    expect(reader.getByText('Identidad · 3 de 8')).toBeVisible();
    expect(reader.getByText(/me cuesta mostrárselo a alguien/)).toBeVisible();
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'ArrowRight' });
    expect(reader.getByText('Vínculos · 4 de 8')).toBeVisible();
    fireEvent.click(cards()[0]);
    fireEvent.click(reader.getByRole('button', { name: 'Anterior' }));
    expect(reader.getByText('Cambios · 8 de 8')).toBeVisible();
    fireEvent.click(reader.getByRole('button', { name: 'Siguiente' }));
    expect(reader.getByText('Deseos · 1 de 8')).toBeVisible();
    fireEvent.click(reader.getByRole('button', { name: 'Cerrar respuestas' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('has nothing to show once the person set the interview aside', () => {
    expect(render(<InterviewAnswers context={sampleContext('dismissed')} />).container).toBeEmptyDOMElement();
  });

  it('names an answer from an older interview by its kind, without inventing a topic', () => {
    const [first] = context.sources;
    render(<InterviewAnswers context={{ ...context, reflection: null, sources: [{ ...first, question: '¿Qué hiciste el sábado?' }] }} />);
    expect(screen.getByRole('heading', { name: 'Tu respuesta' })).toBeVisible();
    for (const { title } of portraitTopics) expect(cards()[0]).not.toHaveTextContent(title);
  });

  it('keeps a text brought from another assistant apart from what the person said', () => {
    const [first] = context.sources;
    const brought = { ...first, id: 'R1', kind: 'import' as const, question: 'Importación desde ChatGPT', answer: 'Sos una persona creativa.' };
    render(<InterviewAnswers context={{ ...context, reflection: null, sources: [brought, { ...first, id: 'R2' }] }} />);
    expect(screen.getByRole('heading', { name: 'Tu respuesta' })).toBeVisible();
    expect(cards()).toHaveLength(1);
    expect(cards()[0]).not.toHaveTextContent('Sos una persona creativa.');
    expect(screen.getByRole('heading', { name: 'Lo trajiste de otra IA' })).toBeVisible();
    fireEvent.click(within(screen.getByRole('group', { name: 'Textos de otra IA' })).getByRole('button'));
    const reader = within(screen.getByRole('dialog', { name: 'Lo trajiste de otra IA' }));
    expect(reader.getByText('Sos una persona creativa.')).toBeVisible();
    expect(reader.getByText('Texto de otra IA')).toBeVisible();
    fireEvent.click(reader.getByRole('button', { name: 'Siguiente' }));
    expect(within(screen.getByRole('dialog', { name: 'Mis respuestas' })).getByText(/1 de 1/)).toBeVisible();
  });
});
