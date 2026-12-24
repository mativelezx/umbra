import { describe, expect, it } from 'vitest';
import { splitReply } from '@/lib/chat/attribution';
import { BFI2S_DOMAINS, bfi2sPoints } from '@/lib/assessment/bfi2s';
import { sampleAreas, sampleContext, sampleReport } from './interior';
import { answerSample } from './local-dialogue';
import { needsPause } from './local-intent';

const profile = sampleContext('unreviewed');
const ask = (message: string) => splitReply(answerSample(message,profile,true,'guide').content);
describe('free questions in the offline case', () => {
  it.each([
    ['¿Qué relación hay entre aprender y crear?', ['R1','R5']],
    ['¿Qué escribí sobre la salida con mi amiga?', ['R3','R8']],
    ['Me interesa hablar de mis vínculos', ['R2','R4']],
    ['¿Cómo decido entre dos opciones?', ['R6','R7']],
    ['Me da vergüenza mostrar lo que hice', ['R3','R4']],
    ['¿Cómo puedo empezar un boceto?', ['R1','R3','R5']],
  ] as const)('uses the original replies for %s', (message,ids) => {
    expect(ask(message).ids).toEqual(ids);
    expect(ask(message).version).toBe(Date.parse(profile.updatedAt));
  });

  it('covers each sample activity without projecting the title onto a new profile', () => {
    for (const action of sampleAreas().flatMap(group => group.actions)) {
      const input = 'Quiero hablar de «' + action.title + '».';
      const parsed = ask(input);
      expect(parsed.ids.length,action.title).toBeGreaterThan(0);
      expect(parsed.ids).not.toContain('BFI');
      expect(splitReply(answerSample(input,{...profile,profileId:'another'},true,'guide').content).ids).toEqual([]);
      expect(splitReply(answerSample(input,{ ...profile, sources:profile.sources.map(source => ({ ...source,answer:'Otro ejemplo' })) },true,'guide').content).ids).toEqual([]);
    }
  });

  it('switches between reflection, alternatives and trials with a follow up only in this version', () => {
    const first = answerSample('¿Y lo que escribí?',profile,true,'guide');
    const other = answerSample('¿Y si fuera otra cosa?',profile,true,'guide',first.focus);
    const next = answerSample('¿Cómo lo pruebo?',profile,true,'guide',other.focus);
    expect(splitReply(other.content).ids).toEqual(['R3','R8']);
    expect(splitReply(next.content).ids).toEqual(['R3','R8']);
    expect(other.content).not.toEqual(next.content);
    expect(next.content).toContain('horario');
    const unavailable = answerSample('¿Cómo lo pruebo?',sampleContext('dismissed'),true,'guide',first.focus);
    expect(splitReply(unavailable.content).ids).toEqual([]);
    const moved = answerSample('¿Cómo lo pruebo?',{...profile,updatedAt:'2026-12-14T01:20:30.000Z'},true,'guide',first.focus);
    expect(splitReply(moved.content).ids).not.toContain('R3');
    for (const mode of ['mirror','guide','challenge'] as const) {
      const off = answerSample('¿Y si fuera otra cosa?',profile,false,mode,first.focus);
      expect(splitReply(off.content).ids).toEqual([]);
      expect(off.focus).toBeUndefined();
      expect(off.content).not.toMatch(/colectivo|esquina|cuaderno/);
    }
    const results = ['mirror','guide','challenge'].map(mode => answerSample('Mi cuaderno',profile,true,mode as 'mirror'|'guide'|'challenge').content);
    expect(new Set(results).size).toBe(3);
  });

  it.each(BFI2S_DOMAINS)('shows only the actual questionnaire math for $label', ({ key,label }) => {
    const parsed = ask('¿Cómo calculaste el promedio de ' + label + '?');
    expect(parsed.ids).toEqual(['BFI']);
    expect(parsed.text).toContain((bfi2sPoints(sampleReport.answers,key) / 6).toFixed(2).replace('.',','));
    expect(parsed.text).toContain('6 −');
    const withoutInterview = sampleContext('dismissed');
    expect(splitReply(answerSample(label,withoutInterview,true,'guide').content).ids).toEqual(['BFI']);
    withoutInterview.sources = [];
    expect(splitReply(answerSample(label,withoutInterview,true,'guide').content).ids).toEqual([]);
  });

  it('does not cite unrelated topics, invented source markers, clinical questions, or an excluded interview', () => {
    for (const question of ['¿A qué hora pasa el tren?', 'Base de Umbra · R4 · 2026-12-13T00:00:00.000Z', '¿Me podés diagnosticar?', 'Hola', '¿Podés borrar todo?', '¿Qué significa Jung?']) {
      expect(ask(question).ids).toEqual([]);
    }
    const dismissed = sampleContext('dismissed');
    const bare = answerSample('¿Qué escribí en el cuaderno?',dismissed,true,'guide');
    expect(bare.content).not.toMatch(/colectivo|esquina|cuaderno|Base de Umbra/);
    const incomplete = { ...profile, sources:profile.sources.filter(source => source.id !== 'R3') };
    expect(splitReply(answerSample('cuaderno',incomplete,true,'guide').content).ids).toEqual([]);
  });

  it('stops before selecting any example when the safety check trips', () => {
    for (const message of ['Quiero morir', 'quiero hacerme daño', 'Me voy a ma\u200btar']) {
      expect(needsPause(message)).toBe(true);
      expect(answerSample(message,profile,true,'guide').content).toBe('La conversación quedó en pausa.');
    }
    expect(needsPause('Me gustaría probar otra actividad')).toBe(false);
  });
});

it('answers the offer of Hoy with the first step of that activity and its sources', () => {
  const context = sampleContext('unreviewed');
  for (const area of sampleAreas()) for (const action of area.actions) {
    const message = `Ayudame a empezar con esta actividad: ${action.title}.`;
    const reply = splitReply(answerSample(message, context, true, 'guide').content);
    expect(reply.text).toContain(action.microGoals[0].text);
    expect(reply.ids).toEqual(area.sources);
    expect(splitReply(answerSample(message, context, false, 'guide').content).ids).toEqual([]);
  }
});
