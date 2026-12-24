import { describe, expect, it } from 'vitest';
import { splitReply } from '@/lib/chat/attribution';
import { activeReflection, readableAnswer } from '@/lib/profile/context';
import { portraitLinks } from '@/lib/profile/portrait-links';
import { interiorPrompts, sampleAreas, sampleContext, sampleProfile, sampleReading, sampleReply, sampleReport } from './interior';

describe('Inside Umbra, fictional case', () => {
  it('keeps the eight original answers distinct from the scored self-report', () => {
    const context = sampleContext('unreviewed');
    expect(context.sources.map(s => s.id)).toEqual(['R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7', 'R8', 'BFI']);
    expect(context.sources.filter(s => s.kind === 'writing').map(s => s.id)).toEqual(['R3', 'R8']);
    expect(portraitLinks(context.sources)).toHaveLength(3);
    expect(context.reflection?.sources).toEqual(['R1', 'R5']);
    expect(sampleReport.answers).toHaveLength(30);
    expect(sampleReport.scores.openness).toBeCloseTo(3);
    expect(context.sources.at(-1)?.answer).toContain('3,33');
  });

  it('reads a stored answer as a sentence and each aspect by its everyday name', () => {
    const read = Object.fromEntries(sampleContext('unreviewed').sources.map(source => [source.id, readableAnswer(source)]));
    expect(read).toMatchObject({ R1: 'Crear algo', R5: 'Aprender, descansar', R7: 'Un brote: estoy empezando algo.' });
    expect(read.R6).toMatch(/^Lo que voy a poder sostener, después cuánta libertad me deja/);
    expect(read.R3).toBe(sampleContext('unreviewed').sources[2].answer);
    expect(read.BFI.split('\n')).toEqual(['Ideas y curiosidad · 3,00 de 5', 'Hábitos y tareas · 3,33 de 5',
      'Energía y vida social · 3,00 de 5', 'Trato y confianza · 2,83 de 5', 'Ánimo y preocupación · 2,50 de 5']);
    // The prompt keeps the names of the published key.
    expect(sampleContext('unreviewed').sources.at(-1)?.answer).toContain('Responsabilidad · 3,33 de 5');
  });

  it('rehearses the same calculation and activity state as the fictional account', () => {
    const context = sampleContext('unreviewed');
    expect(context.sources[2].answer).toContain('Cuando viajo en colectivo por Córdoba');
    expect(context.sources[7].answer).toContain('Me entusiasma tener una fecha');
    expect([4, 9, 11, 17, 23, 25].map(i => sampleReport.answers[i - 1])).toEqual([4, 3, 5, 3, 4, 3]);
    expect(sampleReport.scores.conscientiousness).toBeCloseTo(20 / 6);
    const actions = sampleAreas().flatMap(a => a.actions);
    expect(actions).toHaveLength(6);
    expect(actions[0].title).toBe('Compartir un dibujo ese sábado');
    expect(actions.flatMap(action => action.microGoals)).toHaveLength(12);
  });

  it('replays the follow-up, saved reading and chat excerpts of the same fictional interview', () => {
    const context = sampleContext('unreviewed');
    const profile = sampleProfile('unreviewed');
    expect(context.sources[7].question).toBe('¿Cuándo elegiste algo distinto de lo que solés priorizar? ¿Qué tuvo de especial esa vez?');
    expect(profile).toMatchObject({ archetype: 'creator', archetypeSecondary: 'Explorador' });
    expect(sampleReading.match(/^## .+$/gm)).toEqual([
      '## Lo que contaste', '## Una posible explicación', '## Qué podría cambiar',
      '## Una imagen para pensar', '## Lo que queda por explorar',
    ]);
    const reply = splitReply(sampleReply(context, 'writing', true));
    expect(reply.text).toContain('El sábado dibujá junto a tu amiga sin enseñarle el cuaderno');
    expect(reply.ids).toEqual(['R3', 'R8']);
    expect(sampleReading + reply.text).not.toMatch(/@|https?:|[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}/i);
  });

  it('grounds each prepared reply in the right version and type of evidence', () => {
    const context = sampleContext('explore');
    for (const { id } of interiorPrompts) {
      const parsed = splitReply(sampleReply(context, id, true));
      expect(parsed.ids).toEqual(id === 'report' ? ['BFI'] : id === 'writing' ? ['R3', 'R8'] : ['R1', 'R5']);
      expect(parsed.version).toBe(Date.parse(context.updatedAt));
      expect(parsed.text).not.toContain('2026-');
    }
  });

  it('moves beyond a familiar question without attributing a new trait', () => {
    const known = sampleContext('known');
    expect(activeReflection(known)).toBeNull();
    expect(sampleReply(known, 'why', true)).not.toEqual(sampleReply(sampleContext('explore'), 'why', true));
  });

  it('withdraws all interview excerpts without erasing the independent questionnaire', () => {
    const context = sampleContext('dismissed');
    expect(context.sources.map(s => s.id)).toEqual(['BFI']);
    expect(activeReflection(context)).toBeNull();
    for (const { id } of interiorPrompts) {
      const parsed = splitReply(sampleReply(context, id, true));
      expect(parsed.ids).toEqual(id === 'report' ? ['BFI'] : []);
      expect(parsed.text).not.toMatch(/colectivo|cuaderno|dibujo|amiga/);
    }
  });

  it('never cites the profile when switched off or shares progress across visits', () => {
    for (const { id } of interiorPrompts) {
      const reply = splitReply(sampleReply(sampleContext('explore'), id, false));
      expect(reply.ids).toEqual([]);
      expect(reply.version).toBeNull();
      expect(reply.text).toContain('solo tengo tu pregunta');
    }
    sampleAreas()[0].actions[0].microGoals[0].completed = true;
    expect(sampleAreas()[0].actions[0].microGoals[0].completed).toBe(false);
  });
});
