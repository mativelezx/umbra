import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { stories } from './stories';
import { Guide } from './Guide';

beforeEach(() => vi.stubGlobal('scrollTo', vi.fn()));
afterEach(() => {
  cleanup();
  document.body.replaceChildren();
  window.location.hash = '';
  vi.unstubAllGlobals();
});
const go = (hash: string) => act(() => {
  window.location.hash = hash;
  window.dispatchEvent(new HashChangeEvent('hashchange'));
});
const next = () => fireEvent.click(screen.getByRole('button', { name: 'Seguir' }));

describe('the guide before any script runs', () => {
  it('has the four subjects open and linked in one document', () => {
    document.body.innerHTML = renderToStaticMarkup(<Guide />);
    const pages = Array.from(document.querySelectorAll('[data-guide-page]'));
    expect(pages.map(page => page.id)).toEqual(['como', 'pilares', 'jung', 'actividades']);
    expect(pages.every(page => !page.hasAttribute('hidden'))).toBe(true);
    const tabs = within(screen.getByRole('navigation', { name: 'Temas de la guía' })).getAllByRole('link');
    expect(tabs.map(tab => tab.getAttribute('href'))).toEqual(pages.map(page => `#${page.id}`));
    expect(screen.getByRole('link', { name: 'Volver a la portada' })).toHaveAttribute('href', '/');
  });

  it('keeps the measurement, the experiment and the characters apart', () => {
    document.body.innerHTML = renderToStaticMarkup(<Guide />);
    const text = document.body;
    expect(text).toHaveTextContent('Cinco promedios de 1 a 5');
    expect(text).toHaveTextContent('completar el cuestionario no lo valida');
    expect(text).toHaveTextContent('Por eso no te mostramos esas cifras.');
    expect(text).toHaveTextContent('Se las llama arquetipos y son imágenes para pensar: podés no reconocerte en ninguna.');
    expect(text).toHaveTextContent('No tiene el mismo respaldo que Big Five.');
    expect(text).toHaveTextContent('Es una intención, no una eficacia demostrada.');
    expect(screen.getByRole('link', { name: 'Responder las 30 frases sin cuenta' })).toHaveAttribute('href', '/cuestionario');
    expect(screen.getByRole('link', { name: /Ver las actividades de Ana/ })).toHaveAttribute('href', '/interior#plan');
    expect(screen.getByRole('link', { name: 'Probar la entrevista' })).toHaveAttribute('href', '/recorrido');
  });
});

describe('moving through the guide', () => {
  it('opens a shared address on its subject and follows the browser history', async () => {
    window.location.hash = '#jung';
    render(<Guide />);
    expect(screen.getByRole('link', { name: 'Las ideas de Jung' })).toHaveAttribute('aria-current', 'location');
    await waitFor(() => expect(screen.getByRole('heading', { level: 2, name: 'Jung: otra forma de preguntarte' })).toHaveFocus());
    expect(document.querySelectorAll('[data-guide-page]:not([hidden])')).toHaveLength(1);
    go('#actividades');
    expect(screen.getByRole('heading', { level: 2, name: 'Actividades para tu día' })).toBeVisible();
    expect(document.getElementById('jung')).not.toBeVisible();
    go('');
    expect(screen.getByRole('heading', { level: 2, name: 'Contás algo que te pasó' })).toBeVisible();
  });

  it('carries the chosen situation through the four parts', () => {
    render(<Guide />);
    const story = stories[1];
    fireEvent.click(screen.getByRole('button', { name: story.topic }));
    expect(screen.getByText(story.quote)).toBeVisible();
    next();
    expect(screen.getByRole('heading', { level: 2, name: 'Marcás cómo solés ser' })).toBeVisible();
    next();
    expect(screen.getByText(story.first)).toBeVisible();
    expect(screen.getByText(story.other)).toBeVisible();
    next();
    expect(screen.getByText(story.steps[0])).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Seguir' })).not.toBeInTheDocument();
    const steps = within(screen.getByRole('list', { name: 'Partes del ejemplo' }));
    expect(steps.getByRole('button', { name: 'Tu decisión' })).toHaveAttribute('aria-current', 'step');
    fireEvent.click(screen.getByRole('button', { name: 'Anterior' }));
    expect(screen.getByRole('heading', { level: 2, name: 'La IA no sabe. Supone.' })).toBeVisible();
  });
});

describe('the sum', () => {
  it('scores a reversed phrase with the published key and shows each step', () => {
    render(<Guide />);
    next();
    const total = () => parseInt(document.querySelector('[aria-atomic="true"] strong')!.textContent!);
    fireEvent.click(screen.getByRole('radio', { name: 'Muy de acuerdo' }));
    // Beside the sum and again in the table of the six phrases.
    expect(screen.getAllByText('6 − 5 = 1')).toHaveLength(2);
    const low = total();
    fireEvent.click(screen.getByRole('radio', { name: 'Muy en desacuerdo' }));
    expect(screen.getAllByText('6 − 1 = 5')).toHaveLength(2);
    expect(total() - low).toBe(4);
    // Six rows in the table, and their sum is the one on screen.
    const rows = Array.from(document.querySelectorAll<HTMLElement>('tr[data-value]'));
    expect(rows).toHaveLength(6);
    expect(rows.reduce((sum, row) => sum + Number(row.dataset.value), 0)).toBe(total());
  });
});

describe('the supposition and the decision', () => {
  it('asks a different question from each point of view', () => {
    render(<Guide />);
    next(); next();
    const seen = new Set<string>();
    ['Hechos', 'Ideas', 'Razones', 'Valores'].forEach((name, i) => {
      fireEvent.click(screen.getByRole('button', { name }));
      const question = screen.getByText(stories[0].questions[i]);
      expect(question).toBeVisible();
      seen.add(question.textContent!);
    });
    expect(seen.size).toBe(4);
  });

  it('accepts a no without asking for anything else', () => {
    render(<Guide />);
    next(); next(); next();
    fireEvent.click(screen.getByRole('button', { name: 'La dejo pasar' }));
    expect(screen.getByRole('status')).toHaveTextContent('Está bien terminar acá. No hay racha que perder.');
    fireEvent.click(screen.getByRole('button', { name: 'Ver otra' }));
    expect(screen.getByText(stories[0].steps[1])).toBeVisible();
    expect(screen.getByRole('status')).toHaveTextContent('Tocá una y mirá qué cambia.');
    fireEvent.click(screen.getByRole('button', { name: 'La pruebo' }));
    expect(screen.getByRole('status')).toHaveTextContent('En tu cuenta queda con sus pasos');
  });
});
