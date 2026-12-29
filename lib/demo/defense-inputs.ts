import type { OnboardingAnswer } from '@/types';
import { portraitStep } from '@/lib/onboarding/portrait';

/** Fictional, editable inputs. No profile, generated narrative or scores. */
export interface DefenseInputs {
  interview: OnboardingAnswer[];
  questionnaire: number[];
  letter: string;
}

export const third = 'Mis amigos dicen que soy el que arma los partidos de básquet. Los jueves reservo la cancha y mando el mensaje al grupo. Lo que más disfruto es el rato que nos quedamos charlando después de jugar. Ahí suelen aparecer las ideas para el próximo viaje.';

export const eighth = 'Hacía meses que hablábamos de viajar a Los Gigantes para escalar. Antes quería dejar todo organizado yo y terminaba postergando la salida. Este jueves, después del partido, les propuse ir el sábado. Yo reservé la clase de escalada, un amigo se ocupó del viaje y otra amiga de la comida. Esta vez me animé a repartir las tareas.';

export function defenseInputs(): DefenseInputs {
  // The card assigns the real submission time when the participant advances.
  const at = (index: number) => ({ questionId: portraitStep(index).id, answeredAt: '' });
  return {
    interview: [
      { ...at(0), type: 'multi_choice', selectedIds: ['move', 'people'] },
      { ...at(1), type: 'polarity', value: 75 },
      { ...at(2), type: 'open_text', text: third },
      { ...at(3), type: 'multi_choice', selectedIds: ['act'] },
      { ...at(4), type: 'multi_choice', selectedIds: ['people', 'rest'] },
      { ...at(5), type: 'ranking', orderedIds: ['future', 'others', 'curiosity', 'freedom'] },
      { ...at(6), type: 'metaphor', selectedId: 'bridge' },
      { ...at(7), type: 'open_text', text: eighth },
    ],
    questionnaire: [
      4, 3, 5, 4, 2, 4, 4, 4, 3, 5, 4, 2, 2, 4, 4,
      5, 3, 2, 4, 5, 2, 1, 3, 2, 3, 2, 4, 2, 2, 2,
    ],
    letter: 'Cuando leas esto, acordate de la charla después del básquet que terminó en un viaje a Los Gigantes. ¿Seguiste haciendo lugar para tus amigos y compartiendo la organización de las salidas?',
  };
}
