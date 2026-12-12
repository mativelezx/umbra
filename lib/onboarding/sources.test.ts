import { describe, expect, it } from 'vitest';
import type { OnboardingTurn, OnboardingAnswer, OnboardingQuestion } from '@/types';
import { analysisSources, serializeDynamicTranscript, writtenResponses } from './serialize';
import { matchesQuestion, polarityPosition } from './answer';
import { describeSources, IMPORT_LABEL, personalExcerpt } from './sources';
import { visibleTurn } from './visible';
import { buildOnboardingConductorPrompt, emptyWorkingProfile, OnboardingAnswerSchema } from '@/lib/prompts/onboarding-conductor';

const base = { questionId: 'a', answeredAt: '2026-12-12' };
const common = { id: 'a', prompt: '¿Qué hiciste?', turnIndex: 1, probe: { kind: 'open' as const } };
const one = { id:'one', label:'Un día', meaning:'suposición privada A' };
const two = { id:'two', label:'Otro día', meaning:'suposición privada B' };
const slider: OnboardingQuestion = { ...common, type: 'polarity', leftPole: one, rightPole: two, axis:{ dimension:'openness' } };
const from = (question: OnboardingQuestion, answer: OnboardingAnswer | null): OnboardingTurn =>
  ({ question, answer, insights: ['interpretación tentativa'], signals: [] });
const free = from({ ...common, id: 'b', type: 'open_text', minWords: 10, maxWords: 200, placeholder:'' }, {
  ...base, questionId: 'b', type: 'open_text', text: 'Escribí lo que hice el sábado (a veces es distinto).',
});
const neutral = from(slider, { ...base, type:'polarity', value:50, context:'Cambia cuando estoy cansado.' });

describe('separation of onboarding evidence', () => {
  it.each([40, 45, 50, 60])('preserves a midpoint of %i and never imports meanings', value => {
    const answer: OnboardingAnswer = { ...base, type:'polarity', value };
    const turn = from(slider, answer);
    const interpreter = serializeDynamicTranscript([turn]).texts[0];
    const conductor = buildOnboardingConductorPrompt({priorTurns:[turn], previousAnswer:answer, workingProfile:emptyWorkingProfile(),
      turnNumber:2, maxTurns:8, confidenceThreshold:75}).prompt;
    expect(polarityPosition(value)).toBe('middle');
    for (const text of [interpreter, conductor]) {
      expect(text).toContain('punto medio');
      expect(text).not.toContain('suposición privada');
    }
    expect(interpreter).not.toContain('Otro día');
    expect(interpreter).not.toContain('Un día');
  });
  it('redacts the unverified working interpretation from cards', () => {
    const card = visibleTurn(neutral);
    expect(card.question.prompt).toBe(common.prompt);
    expect(card.answer).toBeNull();
    expect(JSON.stringify(card)).not.toMatch(/suposición privada|tentativa|openness|cansado|probe|meaning|axis/);
  });
  it('keeps notes, imported writing and choices away from the text predictor', () => {
    const session = { status:'completed' as const, turns:[free, neutral], flags:{seeded:true, seedText:'Texto de otra IA.'} };
    const result = analysisSources(session)!;
    expect(result.counts).toEqual({ written:1, answered:2, imported:true });
    expect(result.writing).toEqual(['Escribí lo que hice el sábado (a veces es distinto).']);
    expect(result.texts[0]).toContain(IMPORT_LABEL);
    expect(result.texts[2]).toContain('[Aclaración propia]\nCambia cuando estoy cansado.');
    expect(describeSources(result.texts)).toEqual({ written:1, selected:1, notes:1, imported:true, unknown:0 });
    for (const status of ['in_progress','abandoned'] as const) expect(analysisSources({ ...session, status })).toBeNull();
    for (const turns of [[], [neutral], [free,from(slider,null)], [free,from(slider,{ ...base, questionId:'c', type:'polarity', value:25 })]]) {
      expect(analysisSources({ ...session, turns })).toBeNull();
    }
  });
  it('accepts a replacement in the person’s own words, ignoring the option and the private interpretation', () => {
    const turn = from(slider, { ...base, type:'open_text', text:'  Ninguna de las dos opciones me representa. ' });
    expect(writtenResponses([turn])).toEqual(['Ninguna de las dos opciones me representa.']);
    const text = serializeDynamicTranscript([turn]).texts[0];
    expect(text).toContain('[Respuesta libre]');
    expect(text).not.toMatch(/punto medio|suposición privada|Otro día/);
  });
  it('rejects guessed, missing, repeated, out-of-range or cross-question choices', () => {
    const options = [one,two];
    const q = { ...common, type:'multi_choice' as const, allowMultiple:false, options };
    for (const ids of [[], ['unknown'],['one','two'],['two','two']]) {
      expect(matchesQuestion(q,{ ...base, type:'multi_choice', selectedIds:ids })).toBe(false);
    }
    const ranked = { ...common, type:'ranking' as const, instruction:'Ordená', items:options };
    for (const ids of [['one'],['unknown','one'], ['two','two']]) {
      expect(matchesQuestion(ranked,{ ...base, type:'ranking', orderedIds:ids })).toBe(false);
    }
    expect(matchesQuestion(ranked,{ ...base, type:'ranking', orderedIds:['two','one'] })).toBe(true);
    expect(matchesQuestion(slider,{ ...base, type:'polarity', value:101 })).toBe(false);
    expect(matchesQuestion(slider,{ ...base, type:'polarity', value:25, questionId:'other' })).toBe(false);
    expect(OnboardingAnswerSchema.safeParse({ ...base, type:'polarity', value:25, context:' '.repeat(5) }).success).toBe(false);
    expect(OnboardingAnswerSchema.safeParse({ ...base, type:'polarity', value:25, context:'m'.repeat(601) }).success).toBe(false);
  });
});

describe('older profiles and bounded excerpts', () => {
  it.each([
    ['[Polaridad 50/100] punto medio (alto en rasgo inventado)', 'punto medio'],
    ['[Polaridad 25/100] Buscar ayuda (rasgo inventado)', 'Buscar ayuda'],
    ['[Elección] "Pido ayuda" (rasgo inventado)', 'Pido ayuda'],
    ['[Ranking] "libros" (rasgo inventado) > "música" (otra inferencia)', '"libros" > "música"'],
    ['[Selección] "pensar" (rasgo inventado), "hacer" (otra inferencia)', '"pensar", "hacer"'],
    ['[Metáfora] "Puente" — una figura (rasgo inventado)', '"Puente"'],
  ])('keeps labels without historic automatic mappings for %s', (raw, label) => {
    const sanitized = personalExcerpt('[Pregunta] Prueba\n' + raw);
    expect(sanitized).toContain(label);
    expect(sanitized).not.toMatch(/rasgo inventado|otra inferencia/);
  });
  it('does not strip parentheses or pseudo-tags from genuine free writing', () => {
    const raw = '[Pregunta] Contexto\n[Respuesta libre]\nPienso (a veces) de manera distinta.\n[Selección] "ayer" (por trabajo)';
    expect(personalExcerpt(raw)).toBe(raw);
    expect(describeSources([raw])).toMatchObject({ written:1, selected:0, notes:0 });
  });
  it.each(['[Respuesta libre]\n', '[Selección] "depende"\n[Aclaración propia]\n'])('preserves both ends of %s within the token budget', tag => {
    const text = '[Pregunta] ' + 'l'.repeat(480) + '\n' + tag + 'El martes ' + '𐐷'.repeat(730) + ' salvo los domingos.';
    const compact = personalExcerpt(text);
    expect(Array.from(compact).length).toBeLessThanOrEqual(600);
    expect(compact).toContain(tag + 'El martes');
    expect(compact).toContain('[…]');
    expect(compact.endsWith('salvo los domingos.')).toBe(true);
    expect(decodeURIComponent(encodeURIComponent(compact))).toBe(compact);
  });
});
