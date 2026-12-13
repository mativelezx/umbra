import type { DevelopmentArea, PersonalContext } from '@/types';
import { activeReflection } from '@/lib/profile/context';

/** A visit can start before a generated plan exists. Only the optional
 * interview trial is personal. No checklist here writes to development_plans. */
export function starterActivities(context: PersonalContext | undefined, done: readonly string[]): DevelopmentArea[] {
  const trial = context?.interview === 'available' ? activeReflection(context) : null;
  const group = (id: string, name: string, title: string, description: string, rationale: string, steps: string[]) => ({
    id: 'visit-' + id, name, rationale, actions: [{
      id, title, description,
      microGoals: steps.map((text, index) => {
        const key = id + '-' + index;
        return { id:key, text, completed:done.includes(key) };
      }),
    }],
  });
  const areas = [
    group('choice', 'Práctica breve', 'Una decisión pendiente',
      'Pensá en algo que venís postergando. Elegí una prueba que puedas deshacer si cambiás de idea.',
      'Una prueba chica te permite distinguir qué información te falta y qué ya podrías decidir. Esta actividad es la misma para cualquier persona.',
      ['Nombrá las dos opciones que estás considerando.', 'Elegí algo que puedas probar en diez minutos.', 'Compará lo que esperabas con lo que pasó.']),
    group('talk', 'Práctica breve', 'Preparar una charla',
      'Recordá una conversación que te gustaría retomar. Ensayá cómo la empezarías hoy.',
      'Separar lo que escuchaste de lo que supusiste te deja una pregunta concreta para la próxima charla. Es una propuesta general.',
      ['Elegí una frase que recuerdes bien.', 'Identificá qué parte interpretaste vos.', 'Pensá una pregunta para comprobarlo.']),
    group('attention', 'Práctica breve', 'Una pausa en el día',
      'Hacé una pausa de dos minutos. Pensá en la última tarea que te llevó más tiempo del que esperabas.',
      'Comparar lo planeado con lo que ocurrió puede ayudarte a preparar la próxima tarea. Es una propuesta general.',
      ['Recordá en qué momento cambió el plan.', 'Identificá qué estaba a tu alcance en ese momento.', 'Elegí un cambio chico para la próxima vez.']),
  ];
  if (trial?.trial.trim()) areas.unshift(group('interview', 'De tu entrevista', 'Una idea para probar',
    trial.trial, trial.idea, ['Elegí cuándo probarlo.', 'Hacé la prueba a tu manera.', 'Pensá qué pasó y qué cambiarías si la repetís.']));
  return areas;
}
