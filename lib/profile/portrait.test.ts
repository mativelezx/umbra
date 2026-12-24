import { describe, expect, it } from 'vitest';
import { guidedReply, previewAsks, previewContext, previewRecords } from '@/lib/demo/portrait';
import { matchesQuestion } from '@/lib/onboarding/answer';
import { analysisSources, serializeDynamicTranscript, writtenResponses } from '@/lib/onboarding/serialize';
import { personalSources } from '@/lib/onboarding/sources';
import { portraitSample, at, firstWriting, lastWriting } from '@/lib/onboarding/portrait-fixture.test-helpers';
import { exampleTurns } from '@/lib/demo/context-case';
import {
  interests, energyLabels, portraitStep, nextPortraitStep, endings, bonds, decisions, images, portraitClosing, timeSpent, energy, wishes,
  optionFigures, portraitTopicOf, portraitTopics, portraitView, seedBond, seedOpening,
} from '@/lib/onboarding/portrait';
import { buildClosingPrompt } from '@/lib/prompts/portrait-closing';
import { connectionSources, createReflection, readReflection } from './reflection';
import { personalContext } from './context';
import { AttributionError, groundReply } from '@/lib/chat/grounding';
import { portraitLinks, portraitLinkTitle, relatedQuestions } from './portrait-links';
import type { OnboardingAnswer, OnboardingTurn, PersonalSource } from '@/types';

const sample = portraitSample();
const { texts } = serializeDynamicTranscript(sample);
const records = personalSources(texts);
const closed = (q: { id: string }, selectedIds: string[]): Extract<OnboardingAnswer,{ type: 'multi_choice' }> =>
  ({ type: 'multi_choice', questionId: q.id, answeredAt: at, selectedIds });
const typed = (turn: OnboardingTurn, text: string): OnboardingAnswer =>
  ({ type: 'open_text', questionId: turn.question.id, answeredAt: at, text });
const ordered = decisions.items.map(item => item.id);

describe('portrait interview', () => {
  it('preserves two authentic answers and keeps options, prompts, images, imports and notes out of ML', () => {
    const turns = portraitSample();
    turns[0].answer = { ...closed(wishes, ['alone']), context: 'Un matiz importante para poder conversar.' };
    const result = analysisSources({status:'completed',turns,flags:{}});
    expect(result?.counts).toEqual({ answered: 8, written: 2, imported: false });
    expect(result?.writing).toEqual([firstWriting, lastWriting]);
    expect(result?.texts[0]).toContain('Un matiz importante');
    expect(result?.texts[1]).toContain('Más a solas');
    expect(result?.texts[5]).toContain('"Cuánta libertad me deja" > "Lo que me entusiasma"');
    expect(result?.texts[6]).toContain('Estoy entre opciones.');
    expect(result?.texts[7]).toContain(endings.fork);
    const seeded = analysisSources({ status: 'completed', turns: portraitSample(true), flags: { seeded:true, seedText:'Texto de otra herramienta.' } });
    expect(seeded?.writing).toEqual([firstWriting, lastWriting]);
    expect(seeded?.counts).toEqual({ answered: 3, written: 2, imported: true });
    expect(seeded?.texts[0]).toContain('Texto de otra herramienta.');
  });

  it('resumes known steps only, keeps a previous interview in its own protocol and drops unsupported image interpretations', () => {
    for (let i = 0; i < sample.length; i++) {
      expect(nextPortraitStep(sample.slice(0,i),false)).toEqual(sample[i].question);
    }
    expect(nextPortraitStep(sample, false)).toBeNull();
    expect(nextPortraitStep(exampleTurns(['1','both']), false)).toBeNull();
    expect(nextPortraitStep(sample.slice(0,1), true)).toBeNull();
    expect(nextPortraitStep([{ ...sample[0], answer:null }], false)).toBeNull();
    expect(portraitClosing(typed(sample[6], firstWriting)).prompt).not.toBe(endings.fork);
    expect(portraitClosing({ type: 'metaphor', questionId: images.id, selectedId: 'fork', answeredAt: at, context: 'solo algunos días' }).prompt).not.toBe(endings.fork);
    expect(buildClosingPrompt(sample.slice(0,7)).prompt).not.toContain('workingProfile');
    expect(buildClosingPrompt(sample.slice(0,7)).prompt).not.toContain(lastWriting);
    expect(portraitStep(7,sample[6].answer).prompt).toBe(endings.fork);
  });

  it('rejects mixed absence, made-up options, duplicate, incomplete and out-of-range responses', () => {
    for (const ids of [[], ['rest','rest'], ['rest','learn','people'], ['none','rest'], ['other']]) {
      expect(matchesQuestion(timeSpent, closed(timeSpent, ids))).toBe(false);
    }
    expect(matchesQuestion(timeSpent, closed(timeSpent, ['none']))).toBe(true);
    expect(matchesQuestion(bonds, closed(bonds, ['act','presence']))).toBe(false);
    for (const value of [1,42,51,101,-25,NaN]) expect(matchesQuestion(energy,
      { type: 'polarity', questionId: energy.id, value, answeredAt: at })).toBe(false);
    for (const orderedIds of [ordered.slice(0,3), [...ordered.slice(1), ordered[2]]]) expect(matchesQuestion(decisions,
      { type:'ranking', orderedIds, questionId: decisions.id, answeredAt:at })).toBe(false);
    expect(matchesQuestion(sample[2].question,typed(sample[2], 'Muy breve'))).toBe(false);
    expect(matchesQuestion(sample[2].question,typed(sample[2], 'palabra '.repeat(201)))).toBe(false);
    expect(matchesQuestion(sample[2].question,typed(sample[2], 'palabra '.repeat(10)))).toBe(true);
  });

  it('retains typed replacements as writing for a connected profile and never mistakes them for choices', () => {
    const turns = portraitSample();
    turns[0].answer = typed(turns[0], '"Crear algo"');
    expect(writtenResponses(turns)).toEqual(['"Crear algo"',firstWriting,lastWriting]);
    const newText = serializeDynamicTranscript(turns).texts;
    const links = portraitLinks(personalSources(newText));
    expect(links.map(r => r.sources)).toEqual([['R2','R4'],['R6','R7']]);
    expect(createReflection(turns,newText,null)).toEqual(links[0]);
    expect(readReflection({reflection:links[0]}, personalSources(newText))).toEqual(links[0]);
  });
});

describe('the topic and the light of each question', () => {
  it('finds the topic of every question a person may have been asked, and of nothing else', () => {
    for (let i = 0; i < portraitTopics.length; i++) expect(portraitTopicOf(portraitStep(i).prompt)).toBe(i);
    for (const ending of Object.values(endings)) expect(portraitTopicOf(ending)).toBe(7);
    // The image explained with a note leaves the default last question.
    expect(portraitTopicOf(portraitClosing({ type: 'metaphor', questionId: images.id, selectedId: 'fork', answeredAt: at, context: 'solo algunos días' }).prompt)).toBe(7);
    expect(portraitTopicOf(seedOpening.prompt)).toBe(2);
    expect(portraitTopicOf(seedBond.prompt)).toBe(3);
    for (const other of ['', '¿Qué hiciste?', wishes.prompt.toUpperCase(), 'constructor']) expect(portraitTopicOf(other)).toBe(-1);
  });

  it('repeats the answer in the words of the option and never adds a reading', () => {
    const said = (index: number, answer: OnboardingAnswer | null) => portraitView(sample[index].question, answer);
    expect(said(0, null)).toEqual({ question: wishes.id, figure: 'wishing' });
    expect(said(0, closed(wishes, ['make'])).said).toBe('Crear algo');
    expect(said(0, closed(wishes, ['make', 'rest'])).said).toBe('Crear algo y descansar');
    expect(said(1, { type: 'polarity', questionId: energy.id, value: 25, answeredAt: at }).said).toBe('Más a solas');
    expect(said(5, { type: 'ranking', questionId: decisions.id, orderedIds: ordered, answeredAt: at }).said).toBe('Lo que me entusiasma');
    expect(said(6, { type: 'metaphor', questionId: images.id, selectedId: 'fork', answeredAt: at })).toEqual({ question: images.id, figure: 'forking', said: 'Dos caminos' });
    // Free text is acknowledged, never quoted or summarised by the scene.
    expect(said(2, typed(sample[2], firstWriting)).said).toBe('Con tus palabras');
    expect(said(2, typed(sample[2], '   ')).said).toBeUndefined();
  });

  it('shows the topic again when the answer belongs to another question', () => {
    expect(portraitView(sample[3].question, closed(wishes, ['make']))).toEqual({ question: bonds.id, figure: portraitTopics[3].figure });
  });

  it('has a scene for every option', () => {
    const options = [...interests, ...bonds.options, ...timeSpent.options, ...images.cards];
    for (const { id } of options) expect(optionFigures[id]).toBeTruthy();
  });
});

describe('tentative readings and their sources', () => {
  it('requires two distinct verbatim excerpts for a model reading and falls back to a verifiable rule', () => {
    const valid = {
      idea:'Quizás ensayar distintas versiones de una idea te permita compartirla antes de elegir una.',
      alternative:'Es posible que cuentes esas historias por puro gusto y que tus planes sigan otro ritmo.',
      question:'¿En qué momento te sirve que alguien vea una primera versión?',
      trial:'Mostrá un borrador a alguien de confianza y anotá qué cambió al escucharlo.',
      evidence: [{ id:'R3', fragment:'invento cuentos sobre los viajes' }, { id:'R8', fragment:'pruebo antes de comprometerme' }],
    };
    const model = createReflection(sample,texts,valid);
    expect(model).toMatchObject({kind:'model',sources:['R3','R8']});
    const context = personalContext({id:'synthetic',inputTexts:texts,updatedAt:at,analysisRaw:{reflection:model}});
    expect(connectionSources(context).map(s=>s.id)).toEqual(['R3','R8']);
    for (const other of [{id:'R8',fragment:'Una frase inventada para el ejemplo'},valid.evidence[0],
      { id:'R7',fragment:'Estoy entre opciones.' }, {id:'R6',fragment:'Lo que me entusiasma'}]) {
      expect(createReflection(sample,texts,{...valid,evidence:[valid.evidence[0],other]})).toEqual(portraitLinks(records)[0]);
    }
  });

  it('abstains on a note or invalid record, including a single changed word, even after reloading', () => {
    const links = portraitLinks(records);
    expect(links.map(link => portraitLinkTitle(link,records))).toEqual(['Deseos y tiempo','Energía y vínculos','Decidir hoy']);
    for (const link of links) {
      expect(readReflection({ reflection: { ...link, idea: link.idea + ' Otra idea.' } }, records)).toBeNull();
      for (const id of link.sources) {
        for (const changed of [
          records.map(r => r.id === id ? {...r,note:'Depende del día.'}:r),
          records.map(r => r.id === id ? {...r,answer:r.answer+' otro'}:r),
          records.filter(r => r.id !== id),
        ]) expect(readReflection({reflection:link},changed)).toBeNull();
      }
    }
    const dismissed = personalContext({ id:'synthetic',updatedAt:at,inputTexts:texts,analysisRaw:{reflection:{...links[2],review:'dismissed'}} });
    expect(dismissed.interview).toBe('dismissed');
    expect(dismissed.sources).toEqual([]);
    expect(connectionSources(dismissed)).toEqual([]);
  });

  it('uses only unqualified selections in the offline preview and never rebuilds a hidden context', () => {
    const answers = portraitSample().map(t=>t.answer);
    const preview = previewRecords(answers);
    expect(preview.map(r=>r.id)).toEqual(['R1','R2','R4','R5','R6','R7']);
    expect(JSON.stringify(preview)).not.toContain(firstWriting);
    for (const i of [0,1,2]) {
      for (const review of ['known','explore','unreviewed','dismissed'] as const) {
        const context = previewContext(preview,i,review);
        for (const ask of previewAsks) {
          expect(guidedReply(context,ask.id,false).ids).toEqual([]);
          const reply = guidedReply(context,ask.id,true);
          expect(reply.ids).toEqual(review==='dismissed'?[]:portraitLinks(preview)[i].sources);
          expect(reply.text).not.toMatch(/undefined|invento cuentos|detallado|[0-9]+\/100/u);
        }
      }
    }
    expect(previewRecords(answers.map(a => a && a.type !== 'open_text' ? {...a,context:'En ocasiones.'}:a))).toEqual([]);
  });

  function check(sources: PersonalSource[]) {
    const links = portraitLinks(sources);
    expect(links).toHaveLength(1);
    const link = links[0];
    expect(link.alternative).toBeTruthy();
    expect(link.idea).not.toMatch(/undefined|poder que te|siempre|nunca/u);
    expect(link.sources).toEqual(sources.map(r=>r.id));
    expect(readReflection({reflection:link}, sources)).toEqual(link);
  }
  it('validates the exact saved text of all 462 combinations of desired and recent activities', () => {
    const ids = interests.map(i=>i.id);
    const sets = ids.flatMap((id, i)=>[[id],...ids.slice(i+1).map(other=>[id,other])]);
    expect(sets.length).toBe(21);
    for (const desired of sets) for (const recent of [...sets,['none']]) {
      check(previewRecords([closed(wishes,desired),null,null,null,closed(timeSpent,recent)]));
    }
  });
  it('handles all 25 positions and forms of support without turning a midpoint into a direction', () => {
    for (const [i,label] of energyLabels.entries()) for (const option of bonds.options) {
      const sources = previewRecords([null,{ type:'polarity', questionId: energy.id, value:i*25,answeredAt:at },null,closed(bonds,[option.id])]);
      expect(sources[0].answer).toContain(label);
      check(sources);
    }
  });
  it('uses only complete rankings and exact captions in the 96 decision combinations', () => {
    function permutations(values:string[]):string[][] {
      if(!values.length) return [[]];
      return values.flatMap(id=>permutations(values.filter(item=>item!==id)).map(rest=>[id,...rest]));
    }
    for (const order of permutations(ordered)) for (const card of images.cards) {
      const sources = previewRecords([null,null,null,null,null,
        { type:'ranking',questionId:decisions.id,orderedIds:order,answeredAt:at },
        { type:'metaphor',questionId:images.id,selectedId:card.id,answeredAt:at }]);
      check(sources);
      expect(portraitLinks(sources)[0].idea).not.toContain(card.title);
    }
  });
});

it('requires both citations for an optional dashboard question repeated verbatim in a chat', () => {
  const context = previewContext(records,0,'explore');
  const extra = relatedQuestions(context);
  expect(extra.map(item=>item.topic)).toEqual(['Energía y vínculos','Decidir hoy']);
  const item = extra[1];
  const reply = (sources:string[]) => groundReply(JSON.stringify({reply:item.question,basis:'profile',sources}),context,false);
  expect(()=>reply(['R6'])).toThrow(AttributionError);
  expect(()=>reply(['R1','R5'])).toThrow(AttributionError);
  expect(reply(['R6','R7'])).toContain(item.question);
  expect(relatedQuestions({...context, interview:'unavailable'})).toEqual([]);
  expect(relatedQuestions(previewContext(records,0,'dismissed'))).toEqual([]);
});
