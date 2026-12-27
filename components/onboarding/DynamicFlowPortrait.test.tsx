import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { portraitSample, firstWriting, lastWriting } from '@/lib/onboarding/portrait-fixture.test-helpers';
import { endings } from '@/lib/onboarding/portrait';
import { matchesQuestion } from '@/lib/onboarding/answer';
import { useOnboardingStore } from '@/lib/store/onboarding-store';
import { DynamicFlow } from './DynamicFlow';
import type { OnboardingAnswer, OnboardingTurn } from '@/types';

const sessionId = 'test-session';
const getTurn = (turn: OnboardingTurn, total = 8, done = false) => Response.json({ ok: true, data: {
  sessionId, turnNumber: turn.question.turnIndex + 1, maxTurns: total, done,
  turn: { ...turn, answer: null, insights: [], signals: [] },
} });
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button',{name}));
const write = (value: string) => fireEvent.change(screen.getByRole('textbox'),{target:{value}});
beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_DEMO_MODE','false');
  useOnboardingStore.getState().bindUser('owner');
  useOnboardingStore.getState().reset();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  useOnboardingStore.getState().bindUser(null);
});

it.each([false,true])('submits each original answer through the connected flow (imported: %s)', async seeded => {
  const turns = portraitSample(seeded);
  const answers: OnboardingAnswer[] = [];
  const analysis = vi.fn();
  const finish = vi.fn();
  const calls = vi.fn(async (url: string, init: RequestInit) => {
    const body = JSON.parse(init.body as string);
    if (url === '/api/analyze') {
      analysis(body);
      return Response.json({ok:true,data:{profileId:'completed'}});
    }
    if (body.previousAnswer) answers.push(body.previousAnswer);
    return getTurn(turns[Math.min(answers.length, turns.length - 1)],turns.length,answers.length === turns.length);
  });
  vi.stubGlobal('fetch',calls);
  render(<DynamicFlow onComplete={finish} seededSessionId={seeded ? sessionId : undefined}/>);
  for (const {question,answer} of turns) {
    await screen.findByRole('heading',{name:question.prompt});
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuemax',String(turns.length));
    expect(screen.getByRole('button',{name:'Continuar'})).toBeDisabled();
    // Each way of starting explains itself, in place of «Cómo funciona».
    expect(screen.queryByRole('button',{name:'Cómo funciona'})).toBeNull();
    click('Qué pasa con esto');
    const row = screen.getByText(seeded ? /^Pegás un texto que otra IA/ : /^Contestás ocho preguntas/);
    fireEvent(row.closest('dialog')!,new Event('close'));
    expect(row).not.toBeInTheDocument();
    switch (answer?.type) {
      case 'multi_choice': click(answer.selectedIds[0] === 'make' ? 'Crear algo' : answer.selectedIds[0] === 'learn' ? 'Aprender' : /Que me escuche/); break;
      case 'open_text':
        write('Un ejemplo corto.');
        expect(screen.getByRole('button',{name:'Continuar'})).toBeDisabled();
        write(answer.text);
        break;
      case 'polarity': fireEvent.change(screen.getByRole('slider'),{target:{value:'25'}}); break;
      case 'metaphor': click(/Dos caminos/); break;
      case 'ranking':
        for (const label of ['Cuánta libertad me deja','Lo que me entusiasma','Cómo afecta a otras personas','Lo que voy a poder sostener']) click(label);
        break;
    }
    click('Continuar');
  }
  await waitFor(() => expect(finish).toHaveBeenCalledWith('completed'));
  expect(answers).toHaveLength(turns.length);
  expect(answers.map(a=>a.type === 'open_text'?a.text:null).filter(Boolean)).toEqual([firstWriting,lastWriting]);
  expect(answers.every((a,i)=>matchesQuestion(turns[i].question,a))).toBe(true);
  expect(analysis).toHaveBeenCalledWith({mode:'dynamic',sessionId});
  expect(JSON.parse(String(calls.mock.calls[0][1].body))).toEqual({sessionId:seeded?sessionId:null,previousAnswer:null});
  expect(useOnboardingStore.getState().sessionId).toBeNull();
  expect(localStorage.getItem('umbra-onboarding') ?? '').not.toContain(firstWriting);
});

it('keeps a failed review in place and hides the draft immediately on an account change', async () => {
  const turns = portraitSample();
  const api = vi.fn().mockResolvedValueOnce(getTurn(turns[2])).mockResolvedValueOnce(Response.json({
    ok:false,error:'crisis',severity:'classifier_error',
  }, {status:422}));
  vi.stubGlobal('fetch',api);
  render(<DynamicFlow onComplete={vi.fn()} />);
  await screen.findByRole('textbox');
  write(firstWriting);
  click('Continuar');
  expect(await screen.findByText('No pudimos revisar tu respuesta')).toBeVisible();
  expect(screen.getByRole('textbox')).toHaveValue(firstWriting);
  expect(screen.getByRole('button',{name:'Continuar'})).toBeEnabled();
  act(()=>useOnboardingStore.getState().bindUser('someone-else'));
  expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  expect(screen.queryByText(firstWriting)).not.toBeInTheDocument();
});

it('restores a reviewed position and note from undo and uses the server-selected final question', async () => {
  const turns = portraitSample();
  const answer = { ...turns[1].answer, context:'Depende de la semana.' };
  const closing = {...turns[7],question:{...turns[7].question,prompt:endings.company}};
  const api = vi.fn().mockResolvedValueOnce(getTurn(turns[2])).mockResolvedValueOnce(Response.json({
    ok:true,data:{sessionId,turnNumber:2,turn:{...turns[1],answer:null},previousAnswer:answer},
  })).mockResolvedValueOnce(getTurn(closing));
  vi.stubGlobal('fetch',api);
  render(<DynamicFlow onComplete={vi.fn()}/>);
  await screen.findByRole('textbox');
  click('Revisar la respuesta anterior');
  expect(await screen.findByRole('slider')).toHaveAttribute('aria-valuetext','Más a solas');
  expect(screen.getByRole('textbox')).toHaveValue('Depende de la semana.');
  expect(api.mock.calls[1][0]).toBe('/api/onboarding/undo');
  click('Continuar');
  expect(await screen.findByRole('heading',{name:endings.company})).toBeVisible();
  expect(screen.getByText(/sin dar nombres/)).toBeVisible();
  expect(screen.getByRole('textbox')).toHaveValue('');
  expect(JSON.parse(api.mock.calls[2][1].body).previousAnswer).toMatchObject({value:25,context:'Depende de la semana.'});
});
