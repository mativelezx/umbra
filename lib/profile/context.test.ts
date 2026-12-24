import { describe, expect, it } from 'vitest';
import { createSelfReport } from '@/lib/assessment/bfi2s';
import { splitReply } from '@/lib/chat/attribution';
import { AttributionError, groundReply } from '@/lib/chat/grounding';
import { episodes, exampleContext, exampleReply, exampleReport, exampleTurns } from '@/lib/demo/context-case';
import { comparison, difference, nextContrastQuestion, observe } from '@/lib/onboarding/contrast';
import { analysisSources } from '@/lib/onboarding/serialize';
import { IMPORT_LABEL } from '@/lib/onboarding/sources';
import { buildChatSystemPrompt } from '@/lib/prompts/chat-context';
import { buildNarrativePrompt } from '@/lib/prompts/generate-narrative';
import { buildDevelopmentPlanPrompt } from '@/lib/prompts/development-plan';
import type { PsychologicalProfile, ReflectionReview } from '@/types';
import { contextForOwner, personalContext } from './context';
import { createReflection, readReflection, sourcePassages } from './reflection';

const inputs = ['1', 'action', '75', 'roles'];
const turns = exampleTurns(inputs);
const source = analysisSources({ turns, status: 'completed', flags: {} })!;
const records = source.texts;
const candidate = {
  idea: 'Puede que hayas delegado la escritura y conservado la revisión final.',
  alternative: 'Tal vez esta entrega tenía un requisito de formato que pedía revisar el conjunto.',
  question: '¿En otra entrega habría alcanzado con que cada persona revisara su parte?',
  trial: 'En la próxima entrega, acuerden quién revisa el formato y fijate si volvés a abrir el archivo.',
  evidence: [{ id: 'R1', fragment: 'volví a abrir el archivo' }, { id: 'R2', fragment: 'Actué distinto y el resultado fue parecido' }],
};
const reflection = createReflection(turns, records, candidate)!;
const at = '2026-12-13T00:00:00.000Z';
const report = createSelfReport(Array(30).fill(3), at);
function profile(review: ReflectionReview = 'unreviewed'): PsychologicalProfile {
  return {
    id: 'profile', userId: 'owner', updatedAt: at, createdAt: at, inputMode: 'dynamic',
    inputTexts: records, analysisRaw: {
      reflection: { ...reflection, review }, selfReport: report, reasoning: 'No metadata from here',
      ml: { inputSource: 'user_open_answers', modelVersion: 'ridge_v1' },
    },
    archetype: 'caregiver', archetypeSecondary: 'secreto-simbólico',
    bigFive: { openness: 87, conscientiousness: 81, extraversion: 66, agreeableness: 52, neuroticism: 20 },
    jungFunctions: { Se: 0, Si: 1, Ne: 2, Ni: 3, Te: 4, Ti: 5, Fe: 6, Fi: 7 },
  };
}
function outputs(value: PsychologicalProfile) {
  return [buildChatSystemPrompt(value), buildNarrativePrompt(value).prompt, buildDevelopmentPlanPrompt(value).prompt];
}

describe('guided comparison with no new score', () => {
  it('keeps actual prose apart from labels, imports, clarifications and scales', () => {
    expect(source.writing).toEqual([episodes[1].text]);
    expect(source.counts).toEqual({ written: 1, answered: 4, imported: false });
    expect(turns.map(t => t.question.type)).toEqual(['open_text', 'multi_choice', 'polarity', 'multi_choice']);
    expect(nextContrastQuestion(turns.slice(0, 3), true)).toBeNull();
    expect(nextContrastQuestion(turns.slice(0, 3), false)).toEqual(difference);
    const own = exampleTurns(inputs.slice(0, 2));
    own[1].answer = { type: 'open_text', questionId: comparison.id, text: 'Escribo mi propia opción en esta respuesta.', answeredAt: at };
    expect(nextContrastQuestion(own, false)).toBeNull();
    expect(analysisSources({ turns: own, status: 'completed', flags: {} })?.writing).toHaveLength(2);
  });

  it('tests both episodes, five positions and every branch including abstentions', () => {
    let paths = 0;
    const results = new Set<string>();
    for (const episode of ['0', '1']) for (const option of comparison.options) for (const pole of ['0', '25', '50', '75', '100']) {
      const single = option.id === 'single';
      for (const factor of (single ? observe : difference).options) {
        const ctx = exampleContext([episode, option.id, pole, factor.id], 'unreviewed');
        expect(ctx.interview).toBe('available');
        expect(ctx.sources).toHaveLength(4);
        if (single) {
          expect(ctx.reflection?.kind).toBe('observation');
          expect(ctx.reflection?.alternative).toBeNull();
        } else if (['other', 'unsure'].includes(factor.id)) {
          expect(ctx.reflection).toBeNull();
        } else {
          expect(ctx.reflection).toMatchObject({ kind: 'comparison', sources: ['R2', 'R4'] });
          expect(ctx.reflection?.alternative).toBeTruthy();
          results.add(ctx.reflection!.idea);
        }
        const answer = exampleReply(ctx, 'why', true);
        expect(answer.ids.every(id => ctx.sources.some(r => r.id === id))).toBe(true);
        expect(answer.text).not.toMatch(/undefined|null/);
        if (ctx.reflection?.kind === 'comparison') expect(answer.text).toMatch(/alrededor|se mantuvo|distinguirlos|el esfuerzo/);
        expect(exampleReply(ctx, 'next', false).ids).toEqual([]);
        const enhanced = exampleContext([episode, option.id, pole, factor.id], 'unreviewed', true);
        const withReport = exampleReply(enhanced, 'report', true);
        expect(withReport.ids).toContain('BFI');
        expect(withReport.ids).toHaveLength(ctx.reflection ? ctx.reflection.sources.length + 2 : 1);
        expect(exampleReply(enhanced, 'report', false).ids).toEqual([]);
        paths++;
      }
    }
    expect(paths).toBe(290);
    expect(results.size).toBe(16);
  });

  it('uses a scored optional report without reconstructing a dismissed interview', () => {
    expect(exampleReport.scores.conscientiousness).toBe(4);
    const withReport = exampleContext(inputs, 'dismissed', true);
    expect(withReport.sources.map(entry => entry.id)).toEqual(['BFI']);
    expect(withReport.sources[0].answer).toContain('Responsabilidad · 4,00 de 5');
    expect(exampleReply(withReport, 'report', true).ids).toEqual(['BFI']);
    expect(exampleReply(withReport, 'report', true).text).not.toMatch(/archivo|diapositivas|repartir/);
    expect(exampleReply(exampleContext(inputs, 'explore'), 'report', true).ids).toEqual([]);
    expect(exampleReply(exampleContext(inputs, 'explore', true), 'report', true).ids).toEqual(['R1', 'R2', 'R4', 'BFI']);
  });

  it('does not override a handwritten qualification with the fixed rule', () => {
    const qualified = exampleTurns(inputs);
    const answer = qualified[1].answer;
    if (answer?.type !== 'multi_choice') throw new Error('fixture');
    answer.context = 'No estoy seguro de estar comparando la misma tarea.';
    const shared = analysisSources({ turns: qualified, status: 'completed', flags: {} })!;
    expect(shared.writing).toEqual([episodes[1].text]);
    expect(createReflection(qualified, shared.texts, null)).toBeNull();
  });

  it('validates two literal answer excerpts before keeping a model idea, and discards the copied phrases', () => {
    expect(reflection).toMatchObject({ kind: 'model', review: 'unreviewed', sources: ['R1', 'R2'] });
    expect(reflection).not.toHaveProperty('evidence');
    expect(readReflection({ reflection }, [])).toBeNull();
    expect(personalContext(profile()).reflection).toEqual(reflection);
  });
  it.each([
    null, {}, { ...candidate, review: 'explore' }, { ...candidate, alternative: candidate.idea },
    { ...candidate, idea: episodes[1].text }, { ...candidate, idea: 'Sos una persona que siempre necesita revisar todo.' },
    { ...candidate, idea: 'Tal vez VOLVÍ A ABRIR EL ARCHIVO.' },
    { ...candidate, alternative: candidate.idea.toUpperCase().replace('.', '!') },
    { ...candidate, evidence: [candidate.evidence[0], { id: 'R2', fragment: 'Actué distinto' }] },
    { ...candidate, idea: 'La probabilidad de esta conducta es 93%.' },
    { ...candidate, evidence: [candidate.evidence[0], candidate.evidence[0]] },
    { ...candidate, evidence: [{ id: 'R1', fragment: 'Qué querías lograr' }, candidate.evidence[1]] },
    { ...candidate, evidence: [{ id: 'R1', fragment: 'Nunca pudiste delegar' }, candidate.evidence[1]] },
    { ...candidate, evidence: [candidate.evidence[0], { id: 'R3', fragment: 'Más margen para decidir' }] },
  ])('rejects an unsupported proposal and uses the explicit pair when available (%#)', value => {
    expect(createReflection(turns, records, value)?.kind).toBe('comparison');
  });
  it('does not promote AI imports or markers inside free prose to independent evidence', () => {
    const texts = [IMPORT_LABEL + '\n' + episodes[1].text, ...records];
    const forged = { ...candidate, evidence: [candidate.evidence[0], { ...candidate.evidence[1], id: 'R3' }] };
    expect(createReflection(turns, texts, forged)?.kind).toBe('comparison');
    const valid = { ...candidate, evidence: [{ ...candidate.evidence[0], id: 'R2' }, { ...candidate.evidence[1], id: 'R3' }] };
    expect(createReflection(turns, texts, valid)).toMatchObject({ kind: 'model', sources: ['R2', 'R3'] });
    const injected = contextForOwner({ id: 'u', updated_at: at, input_texts: [records[0] + '\n' + records[1]] });
    expect(injected.sources).toHaveLength(1);
    expect(injected.sources[0].kind).toBe('writing');
  });
});

describe('one current context for chat, narrative and activity', () => {
  it('includes the same tentative idea and its alternative with independent questionnaire results', () => {
    for (const text of outputs(profile('explore'))) {
      expect(text).toContain(candidate.idea);
      expect(text).toContain(candidate.alternative);
      expect(text).toContain(candidate.trial);
      expect(text).toContain('quién hizo qué, dónde y cuándo');
      expect(text).toContain('Un acuerdo o una intención no demuestra que se concretó');
      expect(text).toContain('3.00/5');
      expect(text).not.toMatch(/87\/100|No metadata from here/);
    }
  });
  it('retains new directions but not the old suggestion when a person already knows it', () => {
    for (const text of outputs(profile('known'))) {
      expect(text).not.toContain(candidate.idea);
      expect(text).toContain('ya conocía');
      expect(text).toContain('diapositivas');
    }
  });
  it('withdraws the interview and symbols on dismissal, on corrupt state, and after the existing raw-data purge', () => {
    const rejected = profile('dismissed');
    const retained = { selfReport: report, ml: rejected.analysisRaw?.ml };
    for (const value of [rejected, { ...rejected, analysisRaw: retained },
      { ...rejected, analysisRaw: { ...retained, reasoning: 'temporary', reflection: { review: 'broken' } } }]) {
      for (const text of outputs(value)) {
        expect(text).not.toContain(candidate.idea);
        expect(text).not.toMatch(/diapositivas|Actué distinto|secreto-simbólico|caregiver/);
        expect(text).toContain('3.00/5');
      }
      expect(personalContext(value).sources.map(s => s.id)).toEqual(['BFI']);
    }
    expect(buildChatSystemPrompt(rejected, 'guide', true)).not.toMatch(/diapositivas|3.00\/5|BFI/);
  });
});

describe('chat evidence', () => {
  const context = personalContext(profile('explore'));
  const base = { reply: '¿Quién podía dar por terminada la revisión esa vez?', basis: 'reflection', sources: ['R1', 'R2'] };
  it('stores only reusable IDs with a version, and accepts a response grounded in the current message alone', () => {
    const message = groundReply(JSON.stringify(base), context, false);
    expect(message).not.toContain('diapositivas');
    expect(splitReply(message)).toEqual({ ids: ['R1', 'R2'], text: base.reply, version: Date.parse(at), basis: 'cited' });
    expect(groundReply(JSON.stringify({ ...base, basis: 'message', sources: [] }), context, false)).toBe(base.reply);
    expect(splitReply(groundReply(JSON.stringify({ ...base, basis: 'profile', sources: ['BFI'] }), context, false)).ids).toEqual(['BFI']);
  });
  it.each([
    'unstructured', JSON.stringify({ ...base, sources: ['R1'] }), JSON.stringify({ ...base, sources: ['R1','R1'] }),
    JSON.stringify({ ...base, reply: 'En tu cuestionario aparece una preferencia clara.' }),
    JSON.stringify({ ...base, basis: 'connection', sources: ['R1', 'R4'] }),
    JSON.stringify({ ...base, sources: ['R1','R9'] }), JSON.stringify({ ...base, sources: ['BFI','R1'], basis: 'connection' }),
    JSON.stringify({ ...base, basis: 'message' }), JSON.stringify({ ...base, basis: 'history', sources: [] }),
    JSON.stringify({ ...base, reply: 'Referencia inventada R4' }),
  ])('blocks invalid or unsupported attribution (%#)', value => {
    expect(() => groundReply(value, context, false)).toThrow(AttributionError);
  });
  it('accepts exact quotes only from cited writing or a clarification and keeps ordinary chat free', () => {
    const quote = (reply: string, sources = ['R1']) => groundReply(JSON.stringify({
      basis: sources.length ? 'profile' : 'message', sources, reply,
    }), context, false);
    expect(quote('Acá escribiste «volví a abrir el archivo».')).toContain('volví a abrir');
    expect(quote('Podrías decir “nos vemos mañana”.', [])).toContain('mañana');
    expect(() => quote('Escribiste “volví a abrir el archivo”.', ['R2'])).toThrow(AttributionError);
    expect(() => quote('Escribiste «volví a abrir la puerta».')).toThrow(AttributionError);
    expect(() => quote('Dijiste "Actué distinto y el resultado fue parecido".', ['R2'])).toThrow(AttributionError);
    const qualified = { ...context, sources: context.sources.map(s => s.id === 'R2'
      ? { ...s, note: 'Todavía no ocurrió la segunda entrega.' } : s) };
    expect(groundReply(JSON.stringify({ ...base, reply: 'Aclaraste «Todavía no ocurrió la segunda entrega».',
      basis: 'profile', sources: ['R2'] }), qualified, false)).toContain('Todavía');
  });
  it('reads one complete JSON fence but rejects extra prose or a different envelope', () => {
    const body = '```json\n' + JSON.stringify(base) + '\n```';
    expect(splitReply(groundReply(body,context,false)).ids).toEqual(['R1','R2']);
    for (const invalid of ['Prosa ' + body, body + ' algo', body + body, body.replace('R2','R9')]) {
      expect(() => groundReply(invalid,context,false)).toThrow(AttributionError);
    }
  });
  it('rejects a retired hypothesis even if the old IDs still exist', () => {
    expect(() => groundReply(JSON.stringify(base), personalContext(profile('known')), false)).toThrow(AttributionError);
    expect(() => groundReply(JSON.stringify(base), personalContext(profile('dismissed')), false)).toThrow(AttributionError);
  });
  it('numbers exact spans of long and repeated writing without needing the model to copy it', () => {
    const phrase = 'El viaje terminó en casa.';
    const writing = `${phrase} ${phrase}\n${'una palabra '.repeat(30)}Al final, empecé.`;
    const spans = sourcePassages(writing);
    expect(spans[0].text).toBe(phrase);
    expect(spans[1].start).toBe(phrase.length + 1);
    for (const { start, text } of spans) {
      expect(text.length).toBeLessThanOrEqual(200);
      expect(writing.slice(start, start + text.length)).toBe(text);
    }
    expect(spans.map(p => p.text).join(' ')).toBe(writing.replace('\n',' '));
    const chat = buildChatSystemPrompt(profile('explore'));
    expect(chat).toContain('"passage":2,"text":"Repartimos las diapositivas');
    expect(buildChatSystemPrompt(profile('dismissed'))).not.toContain('"passage":');
  });
  it('requires literal evidence and retains the alternative for a fresh connection without changing the saved proposal', () => {
    const fresh = { ...candidate, idea: 'responsabilidades', alternative: 'criterio',
      evidence: [{ id: 'R1', passage: 2 }, { id: 'R2', passage: 1 }] };
    const wire = (proposal: unknown) => JSON.stringify({ basis: 'connection', proposal });
    const before = JSON.stringify(context);
    const output = splitReply(groundReply(wire(fresh), context, true));
    expect(output.ids).toEqual(['R1', 'R2']);
    expect(groundReply(wire(fresh), context, true)).not.toContain(candidate.evidence[0].fragment);
    for (const { id, fragment } of candidate.evidence) {
      const range = output.ranges?.[id];
      expect(range).toBeDefined();
      const answer = context.sources.find(source => source.id === id)!.answer;
      expect(answer.slice(...range!)).toContain(fragment);
    }
    expect(output.text).toBe(['¿Qué podría pesar más en este caso, cómo se reparten las tareas o saber cuándo darlo por terminado?',
      fresh.trial, fresh.question].join('\n\n'));
    expect(output.text).not.toContain(candidate.evidence[0].fragment);
    const absolute = { ...fresh, question: '¿Esto te pasa siempre al momento de revisar?' };
    const safer = splitReply(groundReply(wire(absolute), context, true));
    expect(safer.text).toContain(fresh.trial);
    expect(safer.text).toContain('¿Qué otra explicación');
    expect(safer.text).not.toContain('siempre');
    expect(safer.ranges).toEqual(output.ranges);
    expect(() => groundReply(wire({ ...absolute, evidence: [] }), context, true)).toThrow(AttributionError);
    expect(() => groundReply(wire({ ...absolute, trial: 'Hacé lo mismo siempre.' }), context, true)).toThrow(AttributionError);
    const trial = 'Durante la próxima entrega, revisá cómo cambió el resultado. '.repeat(6).trim();
    expect(trial.length).toBeGreaterThan(320);
    expect(splitReply(groundReply(wire({ ...fresh, trial }), context, true)).text).toContain(trial);
    expect(readReflection({reflection: { ...reflection, trial }}, context.sources)).toBeNull();
    expect(JSON.stringify(context)).toEqual(before);
    for (const invalid of [
      { ...fresh, trial: trial.repeat(2) },
      { ...fresh, idea: 'dibujar en el trayecto' },
      { ...fresh, alternative: 'constructor' },
      { ...fresh, evidence: [{ id: 'R1', passage: 99 }, fresh.evidence[1]] },
      { ...fresh, evidence: [{ id: 'R1', passage: 0 }, fresh.evidence[1]] },
      { ...fresh, evidence: [{ id: 'R1', passage: 1 }, fresh.evidence[0]] },
      { ...fresh, evidence: [fresh.evidence[0], { id: 'BFI', passage: 1 }] },
      { ...fresh, idea: 'Revisaste el archivo a solas y sin pedir permiso.' },
      { ...fresh, idea: 'Revisaste el archivo antes de salir. Tal vez te importaba el formato.' },
      { ...fresh, alternative: 'El equipo te pidió que ocultaras una parte.' },
      candidate, { ...fresh, alternative: '' }, { ...fresh, alternative: fresh.idea },
      { ...fresh, evidence: [fresh.evidence[0], { id: 'R2', fragment: 'Una frase que no estaba en el registro.' }] },
      { ...fresh, evidence: [fresh.evidence[0], { id: 'R2', fragment: 'Actué distinto' }] },
      { ...fresh, evidence: [fresh.evidence[0], { id: 'R4', fragment: 'Cómo se repartían las tareas' }] },
      { ...fresh, evidence: [fresh.evidence[0], { id: 'BFI', fragment: 'Responsabilidad' }] },
      { ...fresh, idea: 'En tus respuestas al cuestionario apareció la disposición a delegar.' },
    ]) expect(() => groundReply(wire(invalid), context, true)).toThrow(AttributionError);
    const qualified = { ...context, sources: context.sources.map(record => record.id === 'R2'
      ? { ...record, note: 'En realidad no se parecían.' } : record) };
    expect(() => groundReply(wire(fresh), qualified, true)).toThrow(AttributionError);
    expect(() => groundReply(wire(fresh), personalContext(profile('dismissed')), true)).toThrow(AttributionError);
    expect(() => groundReply(wire(candidate), personalContext(profile('known')), true)).toThrow(AttributionError);
  });
  it('keeps the one-episode limit after a person marks the prompt as already known', () => {
    const single = exampleContext(['0','single','50','before'], 'known');
    const inference = JSON.stringify({ ...base, basis: 'connection', sources: ['R1','R2'] });
    expect(() => groundReply(inference, single, false)).toThrow(AttributionError);
    expect(exampleReply(single, 'why', true).text).not.toContain('tercera');
  });
});
