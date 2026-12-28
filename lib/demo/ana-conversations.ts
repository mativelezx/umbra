import { attributedReply, basisMark } from '@/lib/chat/attribution';
import type { PersonalContext } from '@/types';

export interface AnaSeedMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

export interface AnaSeedThread {
  key: number;
  title: string;
  tag: string;
  messages: AnaSeedMessage[];
  preloaded: true;
}

/**
 * Preloaded conversations referenced in the thesis (p. 57, p. 70) and defense
 * guide (pp. 33–34, guion p. 16). Timestamps bind dynamically to the active
 * version of Ana's context so every citation opens her verbatim answers.
 */
export function buildAnaThesisConversations(context: PersonalContext): AnaSeedThread[] {
  const withInterview = context.interview === 'available';
  const cite = (reply: string, ids: string[]) =>
    withInterview
      ? attributedReply(reply, ids, context)
      : reply + basisMark('uncited');

  return [
    {
      key: -1,
      title: 'Retomar el dibujo este sábado (con y sin historia)',
      tag: 'Comparación de la tesis',
      preloaded: true,
      messages: [
        {
          id: 'thesis-compare-q1',
          role: 'user',
          content: 'Quiero retomar el dibujo este sábado. Proponeme un paso concreto y decime en qué te basás.',
        },
        {
          id: 'thesis-compare-a1',
          role: 'assistant',
          content:
            'Agarrá un papel cualquiera —no el «bueno», ese que guardás para cuando estés listo— y dibujá algo que tengas adelante tuyo durante diez minutos, sin borrar.\n\n' +
            'Me baso en algo bastante documentado: la barrera más común para retomar una práctica creativa no es la falta de técnica sino la presión de que el resultado valga la pena. Usar material «descartable» y un objeto concreto (no una idea abstracta) baja esa presión de entrada y te pone en modo observación en lugar de modo juicio.\n\n' +
            'El límite de tiempo hace el resto: te da un cierre claro para que no quede como «tarea abierta». ¿Tiene sentido para lo que tenés en mente, o hay algo del contexto del sábado que cambiaría el enfoque?' +
            basisMark('isolated'),
        },
        {
          id: 'thesis-compare-q2',
          role: 'user',
          content: 'Quiero retomar el dibujo este sábado. Proponeme un paso concreto y decime en qué te basás.',
        },
        {
          id: 'thesis-compare-a2',
          role: 'assistant',
          content: cite(
            'Lo que contás ya tiene bastante forma: una fecha, una esquina elegida, una amiga con su propio cuaderno. El paso más concreto que puedo sugerirte es que antes del sábado elijas una sola fachada como punto de partida, no el recorrido entero, solo la primera. Algo que ya hayas mirado con ganas, como esas persianas o carteles que observás en el colectivo. Así el sábado no arrancás desde cero sino desde algo que ya te llamó la atención.\n\n' +
              'Me baso en que ya acordaste la salida y tenés el hábito de mirar con atención en el camino. Lo que todavía está abierto es qué pasa cuando llegue el momento de hacer el primer trazo frente a otra persona. ¿Hay algo de eso que te genere más expectativa o más incomodidad?',
            ['R3', 'R8'],
          ),
        },
      ],
    },
    {
      key: -2,
      title: '¿Con quién voy a dibujar el sábado? (prender y apagar)',
      tag: 'Control por mensaje',
      preloaded: true,
      messages: [
        {
          id: 'thesis-toggle-q1',
          role: 'user',
          content: '¿Con quién voy a dibujar el sábado?',
        },
        {
          id: 'thesis-toggle-a1',
          role: 'assistant',
          content: cite(
            'Por lo que escribiste en tu entrevista, le propusiste a una amiga salir el sábado a dibujar fachadas y eligieron una esquina cerca de su casa.',
            ['R8'],
          ),
        },
        {
          id: 'thesis-toggle-q2',
          role: 'user',
          content: '¿Y qué quedamos en llevar?',
        },
        {
          id: 'thesis-toggle-a2',
          role: 'assistant',
          content:
            'Parece que este mensaje llegó sin contexto previo. No sé a qué acuerdo te referís ni qué quedaron en llevar. Si me contás un poco más de la salida, te ayudo a revisarlo.' +
            basisMark('isolated'),
        },
        {
          id: 'thesis-toggle-q3',
          role: 'user',
          content: '¿Y qué quedamos en llevar?',
        },
        {
          id: 'thesis-toggle-a3',
          role: 'assistant',
          content: cite(
            'Según lo que contaste sobre la salida del sábado con tu amiga, quedaron en llevar cada una su cuaderno.',
            ['R8'],
          ),
        },
      ],
    },
    {
      key: -3,
      title: 'Modo Espejo · Me da cosa llevar el cuaderno',
      tag: 'Modo Espejo',
      preloaded: true,
      messages: [
        {
          id: 'thesis-mirror-q1',
          role: 'user',
          content: 'Me entusiasma el sábado, pero me da cosa llevar el cuaderno y que vea mis dibujos.',
        },
        {
          id: 'thesis-mirror-a1',
          role: 'assistant',
          content: cite(
            'Aparecen dos cosas al mismo tiempo en lo que contás: por un lado, el entusiasmo de tener una fecha y compañía para dibujar fachadas; por otro, que todavía te cuesta mostrar los dibujos que hacés en casa.\n\n' +
              '¿Qué cambia en vos cuando imaginás abrir el cuaderno para dibujar al lado de ella frente a mostrarle algo que ya terminaste? ¿Qué necesitarías sentir para que el sábado siga siendo disfrutable?',
            ['R3', 'R8'],
          ),
        },
      ],
    },
    {
      key: -4,
      title: 'Modo Guía · Miro cursos pero no practico',
      tag: 'Modo Guía',
      preloaded: true,
      messages: [
        {
          id: 'thesis-guide-q1',
          role: 'user',
          content: 'Hace semanas que miro cursos de dibujo, pero termino sin practicar.',
        },
        {
          id: 'thesis-guide-a1',
          role: 'assistant',
          content: cite(
            'En tu entrevista aparecieron crear algo como deseo y aprender junto con descansar en tu tiempo libre, pero esta vez decidiste cambiar el libreto y proponer una salida concreta el sábado en vez de anotarte en otro curso.\n\n' +
              'Como paso chico antes del sábado, podés anotar en una sola línea una técnica que ya conozcas y probar solo esa en la primera fachada, sin mirar ningún tutorial nuevo hasta volver. ¿Te sirve probar qué duda real aparece recién al dibujar?',
            ['R1', 'R5', 'R8'],
          ),
        },
      ],
    },
    {
      key: -5,
      title: 'Modo Reto · ¿Me falta técnica o me frena mostrar?',
      tag: 'Modo Reto',
      preloaded: true,
      messages: [
        {
          id: 'thesis-challenge-q1',
          role: 'user',
          content: 'Siento que todavía no tengo suficiente técnica para mostrar lo que dibujo.',
        },
        {
          id: 'thesis-challenge-a1',
          role: 'assistant',
          content: cite(
            'Vale la pena poner a prueba esa explicación: en tu relato ya dibujás en casa después de mirar persianas y carteles, y cuando contás algo importante valorás escuchar otro punto de vista. ¿Y si el freno no fuera falta de técnica sino que mostrar algo propio te expone antes de saber cómo va a reaccionar la otra persona?\n\n' +
              'El sábado con tu amiga tenés un experimento simple: llevar el cuaderno sin esperar un dibujo «terminado». ¿Qué tendría que pasar para comprobar si el límite era técnico o era animarte a compartir un boceto?',
            ['R3', 'R4', 'R8'],
          ),
        },
      ],
    },
  ];
}
