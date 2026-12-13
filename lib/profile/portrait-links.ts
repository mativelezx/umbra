import { bonds, decisions, energy, energyLabels, images, timeSpent, wishes } from '@/lib/onboarding/portrait';
import type { MultiChoiceQuestion, PersonalContext, PersonalSource, Reflection } from '@/types';

type LinkText = Pick<Reflection, 'idea' | 'alternative' | 'trial' | 'question'>;

function readChoices(records: PersonalSource[], q: MultiChoiceQuestion) {
  const source = records.find(record => record.question === q.prompt && record.kind === 'choice');
  if (!source || source.note) return null;
  const selected = q.options.filter(item => source.answer.includes(JSON.stringify(item.label)));
  // Trust only an exact, complete server-authored label sequence. An open
  // alternative, an ellipsis or a qualifying note needs its own reading.
  if (!selected.length || selected.length > (q.allowMultiple ? 2 : 1) ||
      (selected.length > 1 && selected.some(item => item.id === 'none')) ||
      selected.map(item => JSON.stringify(item.label)).join(', ') !== source.answer) return null;
  return { source, ids: selected.map(option => option.id) };
}

const wishesInWords: Record<string, string> = {
  make: 'crear algo', learn: 'aprender', people: 'compartir con otros', rest: 'descansar',
  move: 'moverte', alone: 'estar a solas',
};

const trials: Record<string, string> = {
  make: 'En tu próximo rato libre, dejá algo empezado, aunque sea un boceto. Al día siguiente fijate si te dan ganas de retomarlo.',
  learn: 'Elegí una pregunta que te interese. Dedicá un rato a buscar una respuesta y fijate si al terminar te quedan ganas de seguir.',
  people: 'Proponé un plan sencillo a alguien que tengas ganas de ver. Mirá si cambia algo al dejar la fecha acordada.',
  rest: 'Probá reservar un rato sin tareas antes de terminar todo lo demás. Después fijate si pudiste desconectar.',
  move: 'Elegí una manera de moverte que te guste y probala en un momento que ya tengas libre. Fijate si te dieron ganas de repetirla.',
  alone: 'Reservá un rato para vos y elegí en el momento qué hacer. Comparalo con quedarte a solas por casualidad.',
};

function wishLink(wanted: string[], actual: string[]): LinkText {
  const gap = wanted.filter(id => !actual.includes(id));
  const shared = wanted.find(id => actual.includes(id));
  const focus = gap[0] ?? wanted[0];
  const word = wishesInWords[focus];
  const trial = trials[focus];
  if (actual[0] === 'none') return {
    idea: `Quizás la primera decisión sobre ${word} sea qué compromiso podrías mover. En estas dos semanas no tuviste tiempo libre.`,
    alternative: 'Puede haber sido una quincena excepcional. Tal vez en una semana común sí queda espacio.',
    question: 'Al mirar la semana que viene, ¿qué rato depende de vos y cuál depende de alguien más?',
    trial: 'Elegí un hueco posible y fijate qué tendría que cambiar para poder usarlo. Si no lo hay, anotá qué lo ocupa.',
  };
  if (!gap.length) return {
    idea: `Elegiste ${word} tanto para lo que querés como para lo que ya hacés. Quizás quieras cambiar cómo vivís ese rato más que su duración.`,
    alternative: 'También puede ser que te guste tal como es y quieras repetirlo más seguido.',
    question: '¿Preferirías tener el doble de tiempo o el mismo rato sin interrupciones?',
    trial: 'Dejá la duración como está y cambiá una sola condición, por ejemplo las interrupciones. Después fijate si todavía querés más tiempo.',
  };
  if (focus === 'make' && actual.includes('learn')) return {
    idea: 'Aprender puede acercarte a crear algo o dejarte en la etapa de preparación. La diferencia puede estar en cuándo te permitís hacer el primer intento.',
    alternative: 'Quizás estudiás por el placer de aprender y lo que querés crear pertenece a otro ámbito.',
    question: '¿Lo último que aprendiste te dio material para hacer algo propio?',
    trial: 'Antes de buscar otro ejemplo, probá hacer una primera versión con lo que ya sabés. Fijate si aparece una duda más concreta.',
  };
  if (focus === 'alone' && actual.includes('people')) return {
    idea: 'Puede que sea más fácil cuidar un encuentro con otra persona que un rato reservado para vos. Los dos pueden importarte por igual.',
    alternative: 'Quizás justo coincidieron varios encuentros que elegiste y disfrutaste.',
    question: 'Si alguien te propone algo cuando tenías un plan a solas, ¿lo sentís como un cambio de planes?',
    trial: 'Dale hora de inicio y de cierre a un plan tuyo. Fijate si lo reprogramás con el mismo cuidado que una cita.',
  };
  if (focus === 'rest' && actual.includes('alone')) return {
    idea: 'Estar a solas y descansar pueden ser cosas distintas. Tal vez conseguís un rato sin compañía y lo llenás de pendientes.',
    alternative: 'También es posible que el tiempo a solas ya te resulte reparador y simplemente quieras más.',
    question: '¿En qué momento de tu último rato a solas sentiste que habías dejado de estar disponible?',
    trial: 'En el próximo rato a solas elegí una tarea que pueda esperar. Al terminar, compará cómo te sentís.',
  };
  if (focus === 'people' && actual.includes('alone')) return {
    idea: 'Tener un rato libre y lograr que coincida con el de otra persona son dos problemas distintos. Quizás lo difícil sea coordinar los tiempos.',
    alternative: 'También podés haber elegido estar a solas y ahora tener ganas de algo diferente.',
    question: 'Si el próximo encuentro ya estuviera organizado, ¿tendrías ganas de ir?',
    trial,
  };
  if (shared) return {
    idea: `Tanto ${wishesInWords[shared]} como ${word} te interesan. Una posibilidad es que lo primero tenga un momento reservado y lo segundo dependa de que sobre tiempo.`,
    alternative: 'Quizás las dos cosas ya conviven en el mismo rato y las opciones las separaron.',
    question: `¿Podrías aprovechar lo que ya facilita ${wishesInWords[shared]} para hacerle lugar a ${word}?`, trial,
  };
  const recent = wishesInWords[actual[0]];
  return {
    idea: `Puede que ${recent} tenga una ventaja sobre ${word} a la hora de empezar. A veces alcanza con que una opción ya esté a mano cuando se libera un rato.`,
    alternative: `Quizás preferiste ${recent} durante esas semanas y las ganas de ${word} llegaron después.`,
    question: `Si las dos opciones estuvieran listas y llevaran el mismo tiempo, ¿cuál elegirías hoy?`, trial,
  };
}

function energyLink(position: number, need: string): LinkText {
  const quiet = position < 2;
  const social = position > 2;
  const requests: Record<string, string> = {
    listen: 'hablar sin recibir consejos', perspective: 'escuchar otra mirada', act: 'pensar el próximo paso con alguien',
    presence: 'sentir a alguien cerca',
  };
  const support = requests[need];
  if (need === 'depends') return {
    idea: quiet ? 'Quizás el tiempo a solas te ayude a elegir con quién querés hablar antes de decidir qué pedirle.'
      : social ? 'Quizás te dé energía poder elegir con quién compartir cada tema. Dos charlas igual de largas podrían dejarte sensaciones distintas.'
        : 'Quizás influya más la libertad de elegir cómo hablar con cada persona que la cantidad de compañía.',
    alternative: 'Puede que lo decisivo sea el tema de la charla o la energía con la que llegás a ese día.',
    question: '¿Con quién podés elegir entre hablar y quedarte en silencio sin tener que explicarte?',
    trial: 'Compará dos encuentros de duración parecida. Anotá con cuánta energía llegaste a cada uno y cómo te fuiste.',
  };
  if (quiet) return {
    idea: `Quizás el orden te importe. Después de un rato a solas, podría resultarte más fácil ${support}.`,
    alternative: 'También puede ocurrir al revés. Quizás hablar primero te permita disfrutar más del tiempo a solas.',
    question: '¿Cuándo te resulta más fácil saber qué necesitás de la otra persona, antes de verla o durante la charla?',
    trial: 'Antes de tu próxima charla importante, tomate un rato para vos. Fijate si eso cambia lo que querés pedir.',
  };
  if (social) return {
    idea: `Quizás lo que te da energía en un encuentro sea poder ${support}. Hay encuentros que habilitan eso y otros que te piden otro tipo de esfuerzo.`,
    alternative: 'Puede que disfrutes de la compañía por sí misma y solo busques ese tipo de apoyo en temas puntuales.',
    question: '¿Qué cambia entre una charla que te deja con energía y otra que te exige más de la que tenías?',
    trial: 'En dos encuentros próximos observá si terminás con más energía y qué espacio hubo para lo que necesitabas.',
  };
  return {
    idea: `Te sirven por igual la compañía y el tiempo a solas. Cuando hay algo importante en juego, poder ${support} podría inclinar la balanza.`,
    alternative: 'Tal vez esa preferencia tenga que ver con la conversación y no con cómo recuperás energía.',
    question: '¿Recordás una charla que te ayudó a pensar pero igual te dejó con ganas de estar a solas?',
    trial: 'Después de una charla, anotá por separado si te sirvió y si te dejó con energía. Fijate si las dos respuestas coinciden.',
  };
}

// The card's written description is the only part used here. Its drawing,
// title and symbolism never stand for a psychological characteristic.
const stageInWords: Record<string, string> = {
  bloom: 'Cuando empezás algo',
  fork: 'Entre dos opciones',
  bridge: 'Al intentar unir dos partes de tu vida',
  flight: 'Cuando dejás algo atrás',
};

function decisionLink(priority: string, stage: string): LinkText {
  const start = stageInWords[stage];
  if (priority === 'freedom') return {
    idea: `${start}, quizás te resulte más fácil comprometerte si sabés qué parte de la decisión vas a poder revisar después.`,
    alternative: 'Puede que te importe más elegir cómo hacerlo que tener la opción de cambiar de rumbo.',
    question: '¿Qué preferirías poder cambiar, el camino o el destino?',
    trial: 'Elegí algo chico que puedas probar por una semana. Acordá con vos qué día vas a revisarlo y fijate si eso te facilita empezar.',
  };
  if (priority === 'future') return {
    idea: `${start}, imaginar un día común dentro de seis meses podría decirte más que imaginar el primer día.`,
    alternative: 'Tal vez lo que te preocupa sea el esfuerzo inicial. Algo difícil de empezar podría ser fácil de sostener después.',
    question: '¿Qué parte te costaría hacer una vez y cuál te costaría repetir?',
    trial: 'Separá los esfuerzos de una sola vez de los que se repetirían cada semana. Mirá si elegirías lo mismo al verlos por separado.',
  };
  if (priority === 'others') return {
    idea: `${start}, puede cambiar tu elección si distinguís qué esperan de vos los demás y qué imaginás que esperan.`,
    alternative: 'Quizás ya sepas qué quieren y lo que queda por resolver sea cómo repartir el esfuerzo.',
    question: '¿Qué te pidieron directamente y qué estás dando por hecho?',
    trial: 'Antes de decidir, anotá una expectativa que todavía no confirmaste. Si podés, preguntale a la persona involucrada y compará.',
  };
  return {
    idea: `${start}, quizás haya dos cosas distintas que te entusiasman, imaginar el resultado y disfrutar el proceso.`,
    alternative: 'Puede que lo atractivo sea descubrir algo nuevo y que después quieras dedicarte a otra cosa.',
    question: 'Si nadie llegara a ver el resultado, ¿qué parte te seguiría dando ganas de hacer?',
    trial: 'Probá un rato la parte más cotidiana de ese plan. Anotá qué te gustó mientras lo hacías y qué apareció recién al terminar.',
  };
}

function readDecision(records: PersonalSource[]): Reflection | null {
  const ranking = records.find(r => r.kind === 'ranking' && r.question === decisions.prompt && !r.note);
  const present = records.find(r => r.kind === 'metaphor' && r.question === images.prompt && !r.note);
  if (!ranking || !present) return null;
  const ordered = ranking.answer.split(' > ').map(label => decisions.items.find(item => JSON.stringify(item.label) === label));
  if (ordered.length !== decisions.items.length || ordered.some(item => !item) || new Set(ordered).size !== ordered.length) return null;
  const stage = images.cards.find(card => present.answer === JSON.stringify(card.title) + ' — ' + card.description);
  if (!stage || !ordered[0]) return null;
  return { ...decisionLink(ordered[0].id, stage.id), kind: 'comparison', review: 'unreviewed', sources: [ranking.id, present.id] };
}

export function portraitLinks(records: PersonalSource[]): Reflection[] {
  const result: Reflection[] = [];
  const desired = readChoices(records, wishes);
  const actual = readChoices(records, timeSpent);
  if (desired && actual) result.push({
    ...wishLink(desired.ids, actual.ids), kind: 'comparison', review: 'unreviewed',
    sources: [desired.source.id, actual.source.id],
  });
  const recovery = records.find(record => record.kind === 'scale' && record.question === energy.prompt && !record.note);
  const company = readChoices(records, bonds);
  const position = energyLabels.findIndex((label, i) => recovery?.answer === label + (i === 2 ? ' (punto medio)' : ''));
  if (recovery && company && position !== -1) result.push({
    ...energyLink(position, company.ids[0]), kind: 'comparison', review: 'unreviewed',
    sources: [recovery.id, company.source.id],
  });
  const decision = readDecision(records);
  if (decision) result.push(decision);
  return result;
}

export function portraitLinkTitle(link: Reflection, records: PersonalSource[]) {
  const source = records.find(record => record.id === link.sources[0]);
  return source?.question === wishes.prompt ? 'Deseos y tiempo'
    : source?.question === energy.prompt ? 'Energía y vínculos'
      : source?.question === decisions.prompt ? 'Decidir hoy' : null;
}

/** Optional follow-ups share the same input limits as the active reading.
 * No second opinion is written to the profile or promoted over a review. */
export function relatedQuestions(context: PersonalContext) {
  if (context.interview !== 'available' || !context.reflection || context.reflection.review === 'dismissed') return [];
  const active = context.reflection.sources.join(',');
  return portraitLinks(context.sources).filter(link => link.sources.join(',') !== active).map(link => ({
    topic: portraitLinkTitle(link, context.sources), question: link.question, sources: link.sources,
  }));
}
