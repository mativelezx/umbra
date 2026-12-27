import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createSelfReport } from '@/lib/assessment/bfi2s';
const auth = vi.hoisted(() => ({ user: { id: 'owner' } }));
vi.mock('@/lib/providers/auth-context', () => ({ useAuth: () => auth }));
import { SelfReportForm } from './SelfReportForm';
const request = vi.fn();
beforeEach(() => { vi.stubEnv('NEXT_PUBLIC_DEMO_MODE','false'); vi.stubGlobal('fetch', request); request.mockReset(); });
afterEach(() => vi.unstubAllGlobals());
function complete(save = true) {
  fireEvent.click(screen.getByRole('checkbox'));
  fireEvent.click(screen.getByRole('button', { name: 'Empezar las 30 preguntas' }));
  for (let page=0; page<5; page++) {
    screen.getAllByRole('radio').filter((_,i) => i%5 === 2).forEach(radio => fireEvent.click(radio));
    fireEvent.click(screen.getByRole('button', { name: page < 4 ? 'Siguientes 6' : 'Revisar respuestas' }));
  }
  if (save) fireEvent.click(screen.getByRole('button', { name: 'Guardar y ver mi resultado' }));
}
it('lets a person review and correct all answers before any request', async () => {
  request.mockRejectedValue(new Error('offline'));
  render(<SelfReportForm profileId="fixture" onContinue={() => {}} />);
  complete(false);
  expect(request).not.toHaveBeenCalled();
  const choices = screen.getAllByRole('combobox', { hidden: true });
  expect(choices).toHaveLength(30);
  fireEvent.change(choices[16], { target: { value: '5' } });
  fireEvent.click(screen.getByRole('button', { name: 'Guardar y ver mi resultado' }));
  await screen.findByRole('alert');
  const answers = JSON.parse(request.mock.calls[0][1].body).answers;
  expect(answers).toEqual(Array.from({ length: 30 }, (_, i) => i === 16 ? 5 : 3));
});
it('requires opt-in, keeps all questions unanswered, and allows skipping', () => {
  const next=vi.fn(); render(<SelfReportForm profileId="fixture" onContinue={next} />);
  expect(screen.getByRole('button', { name: 'Empezar las 30 preguntas' })).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: 'Qué pasa con esto' }));
  expect(screen.getByText('Nada: es una cuenta.')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Ahora no' }));
  expect(next).toHaveBeenCalledOnce(); expect(request).not.toHaveBeenCalled();
});
it('saves exactly 30 responses, without client scores or ML fields', async () => {
  request.mockResolvedValue({ ok: true, json: async () => ({ ok: true, data: { selfReport: createSelfReport(Array(30).fill(3), '2026-09-07T00:00:00Z') } }) });
  render(<SelfReportForm profileId="fixture" onContinue={() => {}} />); complete();
  await screen.findByText('Tus respuestas quedaron guardadas.');
  expect(JSON.parse(request.mock.calls[0][1].body)).toEqual({ profileId:'fixture', instrument:'bfi-2-s-es-30-v1', answers:Array(30).fill(3), accepted:true });
  expect(screen.getAllByText('En las seis frases elegiste «Neutral, sin opinión».')).toHaveLength(5);
  expect(screen.getByText(/30 respuestas · 6 de septiembre de 2026/)).toBeVisible();
});
it('retains answers after a network error so saving can be retried', async () => {
  request.mockRejectedValue(new Error('offline'));
  render(<SelfReportForm profileId="fixture" onContinue={() => {}} />); complete();
  await screen.findByRole('alert');
  await waitFor(() => expect(screen.getByRole('button', { name: 'Guardar y ver mi resultado' })).toBeEnabled());
  const previous = screen.getAllByRole('combobox', { hidden: true });
  expect(previous).toHaveLength(30);
  previous.forEach(field => expect(field).toHaveValue('3'));
});
it('keeps the on-device questionnaire out of the signed-in profile, even on recalculation', async () => {
  const exit = vi.fn();
  render(<SelfReportForm localOnly onContinue={exit} />);
  expect(screen.getByText('Sin cuenta y sin IA')).toBeVisible();
  expect(screen.queryByText(/Guardamos tus 30/)).toBeNull();
  expect(screen.getByRole('button', { name: 'Empezar las 30 preguntas' })).toBeDisabled();
  expect(screen.queryByRole('button', { name: 'Qué pasa con esto' })).toBeNull();
  complete(false);
  const calculate = () => fireEvent.click(screen.getByRole('button', {name:'Ver mis cinco tarjetas'}));
  calculate();
  expect(screen.getAllByText('En las seis frases elegiste «Neutral, sin opinión».')).toHaveLength(5);
  expect(screen.queryByRole('link', {name:'Ver mis actividades'})).toBeNull();
  fireEvent.click(screen.getByText('Elegí una pregunta para llevarlo a tu día'));
  fireEvent.change(screen.getByRole('combobox'), {target:{value:'extraversion'}});
  expect(screen.getByText(/Recordá dos momentos/)).toBeVisible();
  fireEvent.click(screen.getByRole('button', {name:'Revisar y cambiar respuestas'}));
  const choices = screen.getAllByRole('combobox', {hidden:true});
  expect(choices[16]).toHaveValue('3');
  fireEvent.change(choices[16], { target: { value: '2' } });
  calculate();
  const selected = screen.getByTitle('Cómo se calculó responsabilidad');
  fireEvent.click(selected);
  fireEvent.click(within(selected.closest('details')!).getByRole('button', {name:'Ver el cálculo'}));
  expect(screen.getByText(/19 puntos ÷ 6 ≈ 3,17/)).toBeVisible();
  fireEvent.click(screen.getByRole('button', {name:'Borrar y salir'}));
  expect(exit).toHaveBeenCalledOnce();
  expect(request).not.toHaveBeenCalled();
});
