import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { defenseInputs, third, eighth } from '@/lib/demo/defense-inputs';
import { matchesQuestion } from '@/lib/onboarding/answer';
import { portraitStep, portraitClosing, endings } from '@/lib/onboarding/portrait';
import { analysisSources } from '@/lib/onboarding/serialize';
import { createSelfReport } from '@/lib/assessment/bfi2s';
import { useOnboardingStore } from '@/lib/store/onboarding-store';
import type { OnboardingAnswer, OnboardingTurn } from '@/types';
import Onboarding from '@/app/onboarding/Onboarding';
import ConsentForm from '@/app/consent/ConsentForm';

const owner = 'test-owner';
const auth = vi.hoisted(() => ({ user: { id: 'test-owner' }, loading: false, signOut: vi.fn() }));
vi.mock('@/lib/providers/auth-context', () => ({useAuth: () => auth}));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
beforeEach(() => {
  sessionStorage.clear();
  vi.stubGlobal('scrollTo',vi.fn());
  vi.stubEnv('NEXT_PUBLIC_DEMO_MODE','false');
  useOnboardingStore.getState().bindUser(owner);
  useOnboardingStore.getState().reset();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  useOnboardingStore.getState().bindUser(null);
  sessionStorage.clear();
});

it('asks for consent and keeps the example out of research', () => {
  render(<ConsentForm presentation />);
  const checks = screen.getAllByRole('checkbox');
  expect(checks).toHaveLength(1);
  expect(checks[0]).not.toBeChecked();
  expect(screen.getByRole('button',{name:/de acuerdo/i})).toBeDisabled();
});
it('can leave the presentation without consenting, even after a failed logout', async () => {
  const fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);
  auth.signOut.mockRejectedValueOnce(new Error('offline'));
  render(<ConsentForm presentation />);
  click('Cerrar sesión');
  await screen.findByRole('alert');
  expect(screen.getByRole('checkbox')).not.toBeChecked();
  expect(screen.getByRole('button', { name:'Cerrar sesión' })).toBeEnabled();
  expect(fetch).not.toHaveBeenCalled();
});
it('keeps ordinary consent and the guest route intact', () => {
  render(<ConsentForm />);
  expect(screen.getAllByRole('checkbox')).toHaveLength(2);
  expect(screen.getByRole('link', {name:/Prefiero probar/})).toHaveAttribute('href','/recorrido');
  expect(screen.queryByRole('button',{name:'Cerrar sesión'})).toBeNull();
});
it('never shows another account the prepared interview', () => {
  const fetch = vi.fn();
  vi.stubGlobal('fetch',fetch);
  render(<Onboarding presentation={{ owner:'another-user', inputs:defenseInputs() }} />);
  expect(screen.getByRole('alert')).toHaveTextContent('La sesión cambió');
  expect(fetch).not.toHaveBeenCalled();
});
it('generates two valid writing samples for any of the controlled closing prompts', () => {
  const { interview, questionnaire } = defenseInputs();
  const turns: OnboardingTurn[] = interview.map((answer, index) => ({answer, question:portraitStep(index), signals:[], insights:[]}));
  for (const prompt of Object.values(endings)) expect(matchesQuestion(portraitClosing(null,false,prompt),interview[7])).toBe(true);
  expect(turns.every((turn,index) => matchesQuestion(turn.question,interview[index]))).toBe(true);
  const sources = analysisSources({ status:'completed', turns, flags:{} });
  expect(sources?.writing).toEqual([third,eighth]);
  expect(sources?.counts).toEqual({answered:8,written:2,imported:false});
  expect(createSelfReport(questionnaire,new Date().toISOString()).scores.conscientiousness).toBeCloseTo(20/6);
});
it('honors a saved draft and lets the presenter edit the suggested text before sending', async () => {
  const question = portraitStep(2);
  const text = 'Escribí este ejemplo de mi puño y letra y lo quiero conservar.';
  sessionStorage.setItem('umbra-onboarding-drafts-'+owner,JSON.stringify({ [question.id]: {type:'open_text',questionId:question.id,text} }));
  const fetch = vi.fn().mockResolvedValueOnce(Response.json({ok:true,data:{sessionId:'s',turnNumber:3,maxTurns:8,turn:{question}}}))
    .mockResolvedValueOnce(Response.json({ok:false,error:'crisis',severity:'classifier_error'},{status:422}));
  vi.stubGlobal('fetch',fetch);
  render(<Onboarding presentation={{ owner, inputs:defenseInputs() }} />);
  const box = await screen.findByRole('textbox');
  expect(box).toHaveValue(text);
  const edited = text+' Puedo modificarlo.';
  fireEvent.change(box,{target:{value:edited}});
  click('Continuar');
  await screen.findByRole('alert');
  expect(JSON.parse(fetch.mock.calls[1][1].body).previousAnswer.text).toBe(edited);
  expect(screen.getByRole('textbox')).toHaveValue(edited);
  expect(fetch).toHaveBeenCalledTimes(2);
});
it('submits the eight editable inputs through the connected flow, then the 30 answers and letter only on request', async () => {
  const inputs = defenseInputs();
  const submitted: OnboardingAnswer[] = [];
  const next = vi.fn();
  const analyze = vi.fn();
  const self = vi.fn();
  const letter = vi.fn();
  vi.stubGlobal('fetch',async (url:string, init:RequestInit) => {
    const body = JSON.parse(String(init.body));
    if (url === '/api/onboarding/next') {
      next(body);
      if (body.previousAnswer) submitted.push(body.previousAnswer);
      const i = Math.min(submitted.length,7);
      return Response.json({ok:true,data:{sessionId:'test-interview',turnNumber:i+1,maxTurns:8,done:submitted.length===8,turn:{question:portraitStep(i)}}});
    }
    if (url === '/api/analyze') {
      analyze(body);
      return Response.json({ok:true,data:{profileId:'new-profile'}});
    }
    if (url === '/api/self-report') {
      self(body);
      return Response.json({ok:true,data:{selfReport:createSelfReport(body.answers,new Date().toISOString())}});
    }
    if (url === '/api/carta') {
      letter(body);
      return Response.json({ok:true});
    }
    throw new Error('Unexpected request '+url);
  });
  render(<Onboarding presentation={{owner,inputs}}/>);
  for (let i=0;i<8;i++) {
    await screen.findByRole('heading',{name:portraitStep(i).prompt});
    expect(submitted).toHaveLength(i);
    expect(analyze).not.toHaveBeenCalled();
    if (i===2 || i===7) expect(screen.getByRole('textbox')).toHaveValue(i===2?third:eighth);
    expect(screen.getByRole('button',{name:'Continuar'})).toBeEnabled();
    click('Continuar');
  }
  await waitFor(()=>expect(analyze).toHaveBeenCalledOnce());
  expect(next).toHaveBeenCalledTimes(9);
  expect(submitted.map(a=>({...a,answeredAt:''}))).toEqual(inputs.interview);
  expect(submitted.every(a=>!!a.answeredAt)).toBe(true);
  expect(analyze).toHaveBeenCalledWith({mode:'dynamic',sessionId:'test-interview'});
  const permission=await screen.findByRole('checkbox');
  expect(permission).not.toBeChecked();
  fireEvent.click(permission);
  click('Empezar las 30 preguntas');
  for(let page=0;page<5;page++){
    expect(screen.getAllByRole('radio',{checked:true})).toHaveLength(6);
    click(page===4?'Revisar respuestas':'Siguientes 6');
  }
  expect(self).not.toHaveBeenCalled();
  click('Guardar y ver mi resultado');
  await screen.findByText('Tus respuestas quedaron guardadas.');
  expect(self).toHaveBeenCalledWith({profileId:'new-profile',instrument:'bfi-2-s-es-30-v1',answers:inputs.questionnaire,accepted:true});
  click('Continuar');
  expect(await screen.findByRole('textbox')).toHaveValue(inputs.letter);
  expect(letter).not.toHaveBeenCalled();
  click('Guardar mi carta');
  await waitFor(()=>expect(letter).toHaveBeenCalledWith({profileId:'new-profile',content:inputs.letter}));
  await waitFor(()=>expect(useOnboardingStore.getState().stage).toBe('mode-select'));
  expect(next).toHaveBeenCalledTimes(9);
  expect(analyze).toHaveBeenCalledTimes(1);
},15000);


it('skipping the letter does not start an extra interview while navigating to the dashboard', async () => {
  useOnboardingStore.getState().setCompletedProfile('profile');
  useOnboardingStore.getState().setStage('carta');
  const fetch = vi.fn().mockResolvedValue(Response.json({ok:false, error:'synthetic'}));
  vi.stubGlobal('fetch', fetch);
  render(<Onboarding presentation={{owner,inputs:defenseInputs()}}/>);
  click('Saltear');
  await waitFor(() => expect(useOnboardingStore.getState().stage).toBe('mode-select'));
  expect(fetch).not.toHaveBeenCalled();
});
