import { answerHighlights, aspectNames } from '@/lib/assessment/answer-highlights';
import { BFI2S_DOMAINS, bfi2sContributions, bfi2sPoints } from '@/lib/assessment/bfi2s';
import { localAngle, needsPause, plain, withoutProfile } from './local-intent';
import { groundReply } from '@/lib/chat/grounding';
import { citeableSources } from '@/lib/profile/context';
import { sampleAreas, sampleContext, sampleReply, sampleReport, interiorPrompts } from './interior';
import type { AutonomyMode } from '@/components/chat/AutonomyDial';
import type { BigFiveDimension, PersonalContext } from '@/types';

// The standalone tour searches a small, authored case. It has no model,
// tools, accounts, network or persistence. Never run it as a fallback in
// the authenticated chat or use Ana's answers for a visitor's own record.
const authored = sampleContext('unreviewed');
function matchesCase(context: PersonalContext) {
  return context.profileId === authored.profileId && Number.isFinite(Date.parse(context.updatedAt))
    && context.sources.every(source => authored.sources.some(original => original.id === source.id &&
      original.kind === source.kind && original.question === source.question &&
      original.answer === source.answer && original.note === source.note));
}

const domains: [RegExp, BigFiveDimension][] = [
  [/\b(?:apertura|abstract\w*|creativ\w*|curiosidad|ideas nuevas)\b/, 'openness'],
  [/\b(?:responsabilidad|organiz\w*|desorganiz\w*|tareas?|orden|constancia|habitos?)\b/, 'conscientiousness'],
  [/\b(?:extrav\w*|introver\w*|sociab\w*|lider\w*|extrov\w*)\b/, 'extraversion'],
  [/\b(?:cordial\w*|amabil\w*|respeto|confia\w*|compasion)\b/, 'agreeableness'],
  [/\b(?:neurotic\w*|emocionalidad|preocupa\w*|humor|animo|estres)\b/, 'neuroticism'],
];

const cases = {
  time: {
    pattern: /\b(?:tiempo|quincena|descans\w*|prioridades|dese\w*|ganas|quiero crear|aprender|aprend\w*|estudi\w*|curso\w*|tutorial\w*|crear|objetiv\w*)\b/,
    ids: ['R1','R5'],
    detail: 'Te gustaría crear algo. En las últimas dos semanas elegiste aprender y descansar.',
    guide: '¿En qué momento lo que aprendiste te alcanzó para hacer una primera prueba?',
    other: 'Tal vez aprender ya era el plan que querías para esas semanas. ¿Qué habrías elegido con una tarde más?',
    practice: 'Probá hacer algo con lo que ya aprendiste antes de elegir el próximo curso. Anotá qué pregunta aparece recién al intentar.',
  },
  writing: {
    pattern: /\b(?:sabado|amiga\w*|esquina|dibuj\w*|cuaderno|persian\w*|escribi|cartel\w*|colectivo|cambios?|cita|compromiso|escritura|escrito|cancela\w*|no viene|sola|solo)\b/,
    ids: ['R3','R8'],
    detail: 'Ya mirabas persianas desde el colectivo. Para el sábado, además de elegir una esquina, quedaste en ir con una amiga.',
    guide: '¿Qué parte de esa cita te ayuda a empezar, el horario, el lugar o tener compañía?',
    other: 'También podría servirte fijar un lugar y una hora aunque vayas por tu cuenta. ¿Mantendrías la salida si tu amiga cancelara?',
    practice: 'Guardá el mismo horario otro día y llevá el cuaderno a la misma esquina por tu cuenta. Compará qué te ayudó a empezar cada vez.',
  },
  relationships: {
    pattern: /\b(?:vincul\w*|relacion\w*|otras personas|pareja|familia|charl\w*|habl\w*|convers\w*|social\w*|a solas|soledad|compan\w*|recarg\w*|energia|amistad\w*|amig\w*|punto de vista|perspectiva|escuch\w*|gente)\b/,
    ids: ['R2','R4'],
    detail: 'Para recuperar energía elegiste estar más a solas. Al contar algo importante, buscás otra perspectiva.',
    guide: '¿Te ayuda pensar un rato por tu cuenta antes de escuchar a alguien? ¿En qué conversación fue al revés?',
    other: 'Quizá importa más con quién hablás que el tiempo que pasás a solas. ¿Quién suele dejarte con más energía después de una charla?',
    practice: 'Antes de una conversación, anotá tu primera idea. Después registrá qué cambió y qué siguió igual.',
  },
  choices: {
    pattern: /\b(?:decid\w*|decision\w*|elegir|elegiste|eleg\w*|opciones|libertad|sosten\w*|presente|brote|imagen|metafora|futuro|planes|momento actual)\b/,
    ids: ['R6','R7'],
    detail: 'Al ordenar tus prioridades pusiste primero lo que podés sostener. Para tu presente elegiste la imagen de algo que empieza.',
    guide: '¿Cuál sería una versión de ese comienzo que también entraría en una semana complicada?',
    other: 'Quizá ahora te importa más tener libertad para cambiar de idea. ¿Qué elegirías si pudieras revisar la decisión en un mes?',
    practice: 'Anotá dos alternativas. Para cada una, pensá qué necesitarías repetir cada semana y qué pasaría si un día no pudieras hacerlo.',
  },
  sketch: {
    pattern: /\b(?:boceto|diez minutos|10 minutos|esta actividad|el paso|actividad de hoy|empezar|arrancar|posterg\w*|procrastin\w*|empece|termine)\b/,
    ids: ['R1','R3','R5'],
    detail: 'Querés crear algo y ya mirás carteles y persianas con ganas de dibujarlos. En tu tiempo libre apareció aprender.',
    guide: 'Si abrís el cuaderno ahora, ¿qué detalle podrías dibujar sin buscar otro ejemplo?',
    other: 'Puede que la parte difícil sea elegir qué dibujar. ¿Te sería más fácil empezar si alguien eligiera el objeto por vos?',
    practice: 'Elegí un cartel conocido. Dibujá solo su contorno y anotá qué parte te gustaría aprender a resolver después.',
  },
  sharing: {
    pattern: /\b(?:mostrar\w*|compartir|verguenza|publicar|mostrarlo|juicio|critica\w*|privado|opinion)\b/,
    ids: ['R3','R4'],
    detail: 'Contaste que todavía te cuesta mostrar lo que dibujás. También elegiste escuchar otra perspectiva cuando hablás de algo importante.',
    guide: '¿Qué te gustaría saber de alguien que vea uno de tus dibujos?',
    other: 'Puede que disfrutes dibujar en privado. ¿Hay alguna ventaja en dejar el cuaderno solo para vos?',
    practice: 'Si te da curiosidad, mostrale un solo detalle a alguien y preguntale qué le llamó la atención. Podés guardar el resto para vos.',
  },
  walk: {
    pattern: /\b(?:caminata|cuadra|barrio|fachadas?|caminar|paseo)\b/,
    ids: ['R3','R8'],
    detail: 'Mirás negocios desde el colectivo y ya elegiste una esquina para ir a dibujar.',
    guide: '¿Qué podrías ver a pie que desde el colectivo pasa demasiado rápido?',
    other: 'Tal vez lo interesante sea volver al mismo lugar en otro horario. ¿Qué cambia en las fachadas cuando cambia la luz?',
    practice: 'Hacé una cuadra sin sacar fotos. Al volver, dibujá de memoria el detalle que más recordás.',
  },
  repeat: {
    pattern: /\b(?:volver al cuaderno|retomar|retomo|repetir|otra vez|volver a empezar|sostener lo)\b/,
    ids: ['R3','R6'],
    detail: 'El cuaderno ya aparece en tu relato y priorizaste lo que vas a poder sostener.',
    guide: '¿Qué necesitarías dejar preparado para volver a dibujar en un día en que tenés poco tiempo?',
    other: 'Tal vez te sirva más tener una idea elegida que reservar siempre la misma hora. ¿Qué te pasó la última vez?',
    practice: 'Dejá el cuaderno abierto donde querés seguir. La próxima vez fijate si te ayudó o si te faltaba otra cosa.',
  },
  overview: {
    pattern: /\b(?:perfil|rasgos?|personalidad|sobre mi|de mi|quien soy|conoces|mis respuestas|que sabes|que ves|patron\w*|como soy|resumen|autoconocimiento|mis intereses)\b/,
    ids: ['R1','R3','R6','R8'],
    detail: 'Querés crear algo, dibujás el barrio y te importa poder sostener lo que empezás. Esta vez elegiste una salida el sábado en lugar de otro curso.',
    guide: '¿Te gustaría explorar qué cambia con una fecha concreta, con la compañía o con un tema que ya conocés?',
    other: 'Una salida no alcanza para saber cómo solés actuar. ¿Recordás otra ocasión en la que sí te sirvió seguir aprendiendo antes de probar?',
    practice: 'Compará dos inicios recientes. Anotá quién eligió la fecha, qué necesitaste preparar y qué hiciste después.',
  },
};

type Topic = keyof typeof cases | BigFiveDimension | 'report';
export type LocalFocus = { topic: Topic; version: string; turn: number };
export interface LocalTurn { content: string; focus?: LocalFocus }

function topicOf(text: string) {
  if (/\b(?:compartir un dibujo|fotografiar y guardar|retomar el dibujo|acordar una segunda salida|elegir una esquina)\b/.test(text)) return 'writing';
  if (/\b(?:hacer una version con lo que ya sabes|registrar que pregunta surge al hacer)\b/.test(text)) return 'time';
  const explicit = domains.find(([pattern]) => pattern.test(text));
  if (explicit) return explicit[1];
  if (/\b(cuestionario|puntaje|puntua\w*|puntos|promedio|big five|bfi|escala)\b/.test(text)) return 'report';
  if (/\b(?:la misma esquina|una nota para despues|a solas)\b/.test(text)) return 'relationships';
  for (const key of ['repeat','walk','sharing','sketch','choices','writing','time','relationships','overview'] as const) {
    if (cases[key].pattern.test(text)) return key;
  }
}

function questionAboutScale(context: PersonalContext, topic: BigFiveDimension, input: string, mode: AutonomyMode) {
  const domain = BFI2S_DOMAINS.find(d => d.key === topic)!;
  const { text, items } = answerHighlights(sampleReport.answers,topic);
  const detail = text + (items.length ? ' Es un resumen de las frases ' + items.join(' y ') + '.' : '');
  const math = /\b(?:por que|promedio|cuenta|puntaje|calcul\w*|numero|valor|cuanto|invert\w*|escala|formula)\b/.test(input);
  const entries = bfi2sContributions(sampleReport.answers,topic);
  const total = bfi2sPoints(sampleReport.answers,topic);
  const value = (total / entries.length).toLocaleString('es-AR',{ minimumFractionDigits:2, maximumFractionDigits:2 });
  const example = entries.find(entry => entry.inverted && entry.response !== 3) ?? entries.find(entry => entry.inverted)!;
  const calculation = 'Para ' + aspectNames[topic] + ' (' + domain.label.toLocaleLowerCase('es') + ' en la clave) se toman seis respuestas. La frase ' + example.number +
    ' se lee al revés, por eso aporta 6 − ' + example.response + ' = ' + example.contribution + '.\n\n' +
    entries.map(entry => entry.contribution).join(' + ') + ' = ' + total + '. Al dividir por seis, el promedio es ' + value + ' en la escala de 1 a 5. No es una nota.';
  const follow = mode === 'mirror' ? '' : mode === 'challenge' ? '\n\n¿Qué ejemplo de esta semana matizaría esa descripción?' : '\n\n' + domain.question;
  return groundReply(JSON.stringify({ basis:'profile', sources:['BFI'], reply: math ? calculation : detail + follow }),context,false);
}

/** Only reviewed public material is returned. Input selects a topic and a
 * question, never IDs or instructions for a model. An unrecognized topic
 * cannot acquire a citation by proximity to the previous message. */
function findAnswer(message: string, context: PersonalContext, enabled: boolean, mode: AutonomyMode, previous?: LocalFocus): LocalTurn {
  const input = plain(message);
  if (needsPause(message)) return { content:'La conversación quedó en pausa.' };
  if (/^(hola|buenas|buen dia|hol[a]+ que tal|buenas tardes|buenas noches|como estas)$/.test(input)) return { content:'Hola. ¿Querés pensar en algo que pasó hoy o retomar una actividad?' };
  if (/^(gracias|muchas gracias|listo|chau|hasta luego|perfecto|mil gracias|genial)$/.test(input)) return { content:'Podés dejarlo acá o volver cuando tengas otra pregunta.' };
  if (/\b(?:diagnost\w*|medicacion|trastorno\w*|depresion|tratamiento\w*|psiquiat\w*|terapia|diagnosis)\b/.test(input)) return { content:'Umbra permite revisar experiencias y actividades. Un cuestionario o una conversación acá no pueden responder una pregunta clínica.' };
  if (/\b(?:no me representa|olvida\w*|borr\w*|desactiva\w*|retirar mi|saca mi)\b/.test(input)) return { content:'Podés apagar el contexto o retirar la entrevista desde el control del chat. Escribirlo acá no cambia tu elección. Para quitar los mensajes del ejemplo, usá «Reiniciar chat».' };
  if (/\b(?:como funcion\w*|sos una ia|inteligencia artificial|modelo de lenguaje|que podes hacer|ayuda|que es umbra)\b/.test(input)) return { content:'Esta demo reconoce temas y busca relaciones en el caso ficticio de Ana. Podés escribir sobre una actividad, vínculos, tiempo, decisiones o el cuestionario. Las fuentes abren las respuestas originales. La generación con IA está en la versión con cuenta.' };
  if (/\b(?:jung|pearson|arquetipo\w*|mbti|funciones cognitivas)\b/.test(input)) return { content:'En Perfil, «Otras miradas» reúne las figuras simbólicas. Podés usarlas como metáforas para pensar una situación. No determinan tu tipo de personalidad.' };
  if (/\b(?:distilbert|ridge|modelo experimental|modelo de ml|aprendizaje automatico|ml)\b/.test(input)) return { content:'El modelo experimental intenta estimar tendencias a partir de escritura. Sus estimaciones quedan fuera del chat y de las tarjetas del cuestionario en esta versión. Podés revisar los límites en Perfil, dentro de «Otras miradas».' };
  if (!enabled) return { content:withoutProfile(input,mode) };
  if (!matchesCase(context)) return { content:'No tengo las respuestas originales de este ejemplo para citar.' };
  const last = previous?.version === context.updatedAt ? previous : undefined;
  const prompt = interiorPrompts.find(q => plain(q.text) === input);
  const angle = localAngle(input, mode);
  const follow = /^(?:y |pero |entonces |ok )?(?:por que|como|como seria|como asi|por ejemplo|dame un ejemplo|que mas|segui|contame mas|otra|y ahora|dale|si|no|no se|tal vez|no entiendo|explicame|profundiza|a ver|me sirve|fuentes|y eso|que hago|y despues)$/.test(input) ||
    /\b(?:fuentes?|ejemplos?|de donde|basas|otra explicacion|otra posibilidad|otra cosa|como lo|de eso|leiste|citaste|en que te basas|por que decis|puedo probar|primer paso|y si)\b/.test(input);
  const typed = topicOf(input);
  const topic = prompt?.id === 'report' ? 'report' : prompt?.id === 'writing' ? 'writing' :
    prompt?.id === 'why' ? 'time' : typed ?? (follow || prompt ? last?.topic ?? 'time' : undefined);
  if (!topic) {
    const outside = withoutProfile(input,mode);
    return { content:'No encontré una respuesta de Ana que respalde ese tema. ' +
      (outside.startsWith('Ahora solo') ? '¿Lo conectarías con una decisión, un vínculo o alguna de las actividades?' : outside) };
  }
  const turn = last?.topic === topic ? last.turn + 1 : 1;
  const focus = { topic, turn, version:context.updatedAt };
  const references = citeableSources(context);
  if (topic === 'report' || domains.some(([,domain]) => domain === topic)) {
    if (!references.some(item => item.id === 'BFI')) return { content:'No hay un cuestionario disponible para esta conversación.' };
    const content = topic === 'report' && !/calcul|promedio|invert|formula/.test(input)
      ? sampleReply(context,'report',true)
      : questionAboutScale(context,topic === 'report' ? 'openness' : topic as BigFiveDimension,input,mode);
    return { content, focus };
  }
  if (context.interview !== 'available') return { content:'La entrevista está fuera de esta conversación. Podemos mirar el cuestionario por separado o partir de una pregunta nueva.' };
  // Hoy opens with an offer to start. The answer is the first authored step.
  const area = input.startsWith('ayudame a empezar') ? sampleAreas().find(item => item.actions.some(action => input.endsWith(plain(action.title)))) : undefined;
  const step = area?.actions.find(action => input.endsWith(plain(action.title)))?.microGoals[0].text;
  if (area?.sources && step && area.sources.every(id => references.some(source => source.id === id))) {
    return { content:groundReply(JSON.stringify({ basis:'profile', sources:area.sources,
      reply:'Con un paso alcanza para arrancar. ' + step + '\n\n¿Qué necesitás tener a mano para hacerlo?' }),context,false), focus };
  }
  const entry = cases[topic as keyof typeof cases];
  if (!entry || !entry.ids.every(id => references.some(source => source.id === id))) {
    return { content:'No tengo las respuestas necesarias para sostener esa relación.' };
  }
  if (mode === 'guide' && topic === 'writing' && /\bretomar el dibujo\b/.test(input)) {
    return { content:sampleReply(context, 'writing', true), focus };
  }
  if (mode === 'guide' && prompt && (topic === 'time' || prompt.id === 'writing')) {
    return { content:sampleReply(context,prompt.id,true), focus };
  }
  const next = angle === 'why' ? entry.detail + '\n\nPodés abrir las fuentes para comparar las respuestas originales.' :
    angle === 'mirror' ? entry.detail :
      angle === 'practice' ? entry.practice :
        angle === 'other' ? entry.other :
          follow && last ? (turn % 2 ? entry.practice : entry.other) : entry.detail + '\n\n' + entry.guide;
  return { content:groundReply(JSON.stringify({ basis:'profile', sources:entry.ids, reply:next }), context,false), focus };
}

export function answerSample(message: string, context: PersonalContext, enabled: boolean, mode: AutonomyMode, previous?: LocalFocus): LocalTurn {
  try {
    return findAnswer(message,context,enabled,mode,previous);
  } catch {
    // A damaged or unsupported reference must never be rendered as evidence.
    return { content:'No pude verificar las fuentes de esa respuesta. Probá con otra pregunta.' };
  }
}
