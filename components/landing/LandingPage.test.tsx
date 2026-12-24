import { afterEach, describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { getByRole, within } from '@testing-library/react';
import { sampleAreas, sampleContext, sampleReport } from '@/lib/demo/interior';
import ana from '@/lib/demo/ana.json';
import LandingPage from '@/app/page';

afterEach(() => document.body.replaceChildren());

/** What arrives before any script runs. */
function landing() {
  document.body.innerHTML = renderToStaticMarkup(<LandingPage />);
  return document.body;
}

describe('the landing without JavaScript', () => {
  it('says what Umbra does, who takes part and where it stops', () => {
    const page = landing();
    expect(getByRole(page, 'heading', { level: 1 })).toHaveTextContent('La misma pregunta, con o sin tu historia.');
    expect(within(page).getByRole('heading', { level: 2, name: 'Contás. Umbra propone. Decidís.' })).toBeInTheDocument();
    expect(page).toHaveTextContent('Claude, de Anthropic');
    expect(page).toHaveTextContent('No pasó el control en español, así que no te mostramos su número');
    expect(page).toHaveTextContent('Sin respaldo, sin cifra.');
    for (const limit of ['No es terapia.', 'No da diagnósticos.', 'No te pone una etiqueta.']) expect(within(page).getByText(limit)).toBeInTheDocument();
    expect(page).toHaveTextContent('Todavía no se demostró que mejore el bienestar');
    expect(page).toHaveTextContent('Ana y sus respuestas son ficticias');
    expect(page).not.toHaveTextContent('anclados en psicología seria');
  });

  it('keeps every entrance that does not need an account', () => {
    const page = within(landing());
    expect(page.getByRole('link', { name: 'Recorrer el ejemplo de Ana' })).toHaveAttribute('href', '/interior');
    expect(page.getByRole('link', { name: 'Entrar a su cuenta' })).toHaveAttribute('href', '/interior');
    // The privacy page names this link when it explains the public questionnaire.
    expect(page.getByRole('link', { name: 'Probar sin cuenta' })).toHaveAttribute('href', '/cuestionario');
    expect(page.getByRole('link', { name: /^La entrevista/ })).toHaveAttribute('href', '/recorrido');
    expect(page.getAllByRole('link', { name: 'Crear mi cuenta' }).map(link => link.getAttribute('href'))).toEqual(['/register', '/register']);
    for (const topic of ['pilares', 'jung', 'actividades']) {
      expect(page.getAllByRole('link').filter(link => link.getAttribute('href') === `/guia#${topic}`)).toHaveLength(1);
    }
  });

  it('answers the usual questions in the document itself', () => {
    const page = landing();
    const questions = within(page).getByRole('region', { name: 'Antes de empezar' });
    expect(questions.querySelectorAll('details')).toHaveLength(5);
    expect(questions).toHaveTextContent('No ofrece terapia, diagnósticos ni tipos MBTI');
    expect(questions).toHaveTextContent('Supabase guarda tus datos y Anthropic recibe el texto');
  });

  it('takes its samples, word for word, from the account a visitor can open', () => {
    const page = landing();
    const quotes = Array.from(page.querySelectorAll('#de-donde-sale blockquote'), node => node.textContent!);
    const said = sampleContext('unreviewed').sources.find(source => source.id === 'R8')!.answer;
    expect(quotes).toHaveLength(2);
    expect(said).toContain(quotes[0]);
    expect(ana.narrative).toContain(`> ${quotes[1]}`);
    const first = sampleAreas()[0];
    expect(within(page).getByText(first.actions[0].description)).toBeInTheDocument();
    expect(first.sources).toEqual(['R3', 'R8']);
    const mean = sampleReport.scores.conscientiousness;
    expect(page).toHaveTextContent(`÷ 6 ≈ ${mean.toFixed(2).replace('.', ',')}`);
  });
});
