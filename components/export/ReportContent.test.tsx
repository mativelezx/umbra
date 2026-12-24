import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DEMO_PROFILE, DEMO_NARRATIVE } from '@/lib/demo/seed';
import { ReportContent } from './ReportContent';
import { createSelfReport } from '@/lib/assessment/bfi2s';
import { sampleProfile } from '@/lib/demo/interior';
import { interviewForReport } from './InterviewPage';

describe('print report preserves and explains the result', () => {
  it('keeps interview excerpts out of the document by default and adds only the attributed ones on request', () => {
    const data = { profile: sampleProfile('unreviewed'), userName: 'Ana', plan: null, narrative: null };
    const { container, rerender } = render(<ReportContent data={data} />);
    expect(container.querySelector('.pdf-interview')).toBeNull();
    rerender(<ReportContent data={data} interview={interviewForReport(data.profile)} />);
    const page = container.querySelector('.pdf-interview');
    expect(page).toHaveTextContent('Una regla de la entrevista');
    expect(page).toHaveTextContent('Respuesta 1');
    expect(page).toHaveTextContent('Respuesta 5');
    expect(page).not.toHaveTextContent('Respuesta 3');
    expect(page).not.toHaveTextContent('BFI-2-S');
  });
  it('never offers an inactive idea or recovers missing sources from old profile data', () => {
    expect(interviewForReport(sampleProfile('known'))).toBeNull();
    expect(interviewForReport(sampleProfile('dismissed'))).toBeNull();
    expect(interviewForReport({ ...sampleProfile('explore'), inputTexts: [] })).toBeNull();
    expect(interviewForReport(DEMO_PROFILE)).toBeNull();
  });
  it('prints questionnaire scores separately and does not add a second break after the cover', () => {
    const { container } = render(<ReportContent data={{ profile: { ...DEMO_PROFILE, analysisRaw: { ...DEMO_PROFILE.analysisRaw, selfReport: createSelfReport(Array(30).fill(3), '2026-09-08T01:30:00Z') } }, userName: 'Prueba', narrative: null, plan: null }} />);
    expect(screen.getAllByText('Promedio · 3,00')).toHaveLength(5);
    expect(container.querySelectorAll('.pdf-ml-appendix .pdf-dimension')).toHaveLength(0);
    expect(screen.queryByText('evidencia insuficiente — sin cifra')).not.toBeInTheDocument();
    expect(container.querySelector('.pdf-ml-appendix')).toHaveTextContent(/tu cuestionario ya tiene/i);
    expect(container.querySelector('.pdf-self-report')).not.toHaveClass('pdf-new-page');
    expect(container).toHaveTextContent('La IA no interviene en este cálculo');
    expect(screen.getAllByText('En las seis frases elegiste «Neutral, sin opinión».')).toHaveLength(5);
    expect(container).toHaveTextContent('No es una nota ni un percentil');
    expect(container).toHaveTextContent('BFI-2-S en español · 7 de septiembre de 2026');
    expect(screen.getByRole('img', { name: /^umbra$/ })).toBeInTheDocument();
  });
  it('retains full saved content, explains terms, and prints no unvalidated bars', () => {
    const { container } = render(<ReportContent data={{ profile: DEMO_PROFILE, userName: 'Persona ficticia', narrative: DEMO_NARRATIVE + '\n\nÚltimo párrafo conservado.', plan: { areas: [{ id: 'a', name: 'Una propuesta', rationale: 'Se en 18 y Ti alto (78).', actions: [{ id: 'b', title: 'Mirar un detalle', description: 'Descripción conservada.', microGoals: [{ text: 'Primer paso conservado.' }] }] }] } }} />);
    expect(container).toHaveTextContent('Último párrafo conservado.');
    expect(container).toHaveTextContent('Se (Sensación extravertida) en 18');
    expect(container).toHaveTextContent('Ti (Pensamiento introvertido) alto (78)');
    expect(container).toHaveTextContent('Descripción conservada.');
    expect(container).toHaveTextContent('Primer paso conservado.');
    expect(container.querySelectorAll('.pdf-ml-appendix .pdf-dimension')).toHaveLength(0);
    expect(screen.queryByText('evidencia insuficiente — sin cifra')).not.toBeInTheDocument();
    expect(container.querySelectorAll('.pdf-bar')).toHaveLength(0);
    expect(container.querySelectorAll('.pdf-function')).toHaveLength(8);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Persona,');
    expect(container).toHaveTextContent('Por ejemplo: Notar el sonido, la temperatura');
    expect(container).toHaveTextContent('Algo con lo que no coincido o quiero revisar');
    expect(container.querySelectorAll('.pdf-notes')).toHaveLength(3);
    expect(Array.from(container.querySelectorAll('.pdf-cover .pdf-figure img'), image => image.getAttribute('src')))
      .toEqual(['/umbra/layer-printing-shadow.webp', '/umbra/layer-printing.webp']);
    expect(container.querySelectorAll('.pdf-section[data-current]')).toHaveLength(1);
    expect(container.querySelectorAll('.pdf-section')).toHaveLength(8);
    expect(container.querySelector('.pdf-action-opening img')).toHaveAttribute('loading', 'eager');
  });
  it('offers personal notes without inventing a missing narrative or plan', () => {
    const { container } = render(<ReportContent data={{ profile: DEMO_PROFILE, userName: null, narrative: null, plan: null }} />);
    expect(container.querySelector('.pdf-reading')).toBeNull();
    expect(container.querySelector('.pdf-action')).toBeNull();
    expect(container.querySelectorAll('.pdf-function')).toHaveLength(8);
    expect(container).toHaveTextContent('Lo importante');
    expect(container).not.toHaveTextContent('undefined');
    expect(screen.getByRole('heading', { name: 'Tu cuestionario está pendiente.' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Completar mi cuestionario en Umbra' })).toHaveAttribute('href', 'https://umbra-sigma.vercel.app/assessment');
  });
  it('places the user questionnaire before the reading and the ML appendix after the activities', () => {
    const { container } = render(<ReportContent data={{ profile: { ...DEMO_PROFILE, analysisRaw: { ...DEMO_PROFILE.analysisRaw, selfReport: createSelfReport(Array(30).fill(3), '2026-09-07T12:00:00Z') } }, userName: 'Prueba', narrative: DEMO_NARRATIVE, plan: { areas: [{ id: 'a', name: 'Una propuesta', rationale: 'Una invitación general.', actions: [{ id: 'b', title: 'Escribir una idea', description: 'Anotá lo que elegís.', microGoals: [] }] }] } }} />);
    const sections = Array.from(container.querySelectorAll('.pdf-section'));
    expect(sections.indexOf(container.querySelector('.pdf-self-report')!)).toBeLessThan(sections.indexOf(container.querySelector('.pdf-reading')!));
    expect(sections.indexOf(container.querySelector('.pdf-ml-appendix')!)).toBeGreaterThan(sections.findIndex(section => section.querySelector('.pdf-action')));
  });

  it('prints only reportable ML numbers when a future model has mixed dimension statuses', () => {
    const { container } = render(<ReportContent data={{ profile: { ...DEMO_PROFILE, analysisRaw: { ml: { modelVersion: 'future-verified-model', perDimensionStatus: { openness: 'ok', conscientiousness: 'low_confidence', extraversion: 'low_confidence', agreeableness: 'not_applicable', neuroticism: 'low_confidence' } } } }, userName: 'Prueba', narrative: null, plan: null }} />);
    expect(container.querySelectorAll('.pdf-ml-appendix .pdf-dimension')).toHaveLength(1);
    expect(container.querySelector('.pdf-ml-appendix .pdf-dimension')).toHaveTextContent('Ideas y curiosidad');
    expect(container.querySelector('.pdf-ml-appendix')).toHaveTextContent(/no pudieron evaluarse: Trato y confianza/i);
    expect(container.querySelector('.pdf-ml-appendix')).not.toHaveTextContent(/tu cuestionario ya tiene/i);
  });
});
