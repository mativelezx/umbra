import { classifyMessage, CRISIS_PATTERNS } from '@/lib/chat/crisis-lexicon';
import type { AutonomyMode } from '@/components/chat/AutonomyDial';

export const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu,'')
  .toLocaleLowerCase('es').replace(/[^\p{L}\d]+/gu,' ').trim();

export function needsPause(message: string) {
  try {
    const cleaned = message.normalize('NFKC').replace(/\p{Cf}/gu, '').replace(/\s+/g, ' ').trim();
    return classifyMessage(cleaned).severity !== 'none'
      || CRISIS_PATTERNS.some(({ pattern }) => pattern.test(cleaned) || pattern.test(plain(cleaned)))
      || /\b(?:quiero morir(?:me)?|hacerme dano|no seguir viviendo|me voy a matar|lastimarme|quitarme la vida|terminar con mi vida)\b/.test(plain(cleaned));
  } catch {
    return true;
  }
}

export function localAngle(input: string, mode: AutonomyMode) {
  if (/\b(?:fuentes?|de donde|por que|en que te bas\w*|de que respuesta|citas?|evidencia|referencias?|como sabes|mostra\w* las respuestas)\b/.test(input)) return 'why';
  if (/\b(?:como (?:lo )?(?:pruebo|hago|empiezo|aplico|llevo)|ejemplos?|pasos?|probar|intent\w*|acciones?|practica\w*|que hago|que puedo hacer|hoy|ejercicio\w*|consejo\w*)\b/.test(input)) return 'practice';
  if (/\b(?:otra cosa|otra forma|otra opcion|otra lectura|otra explicacion|otra posibilidad|alternativ\w*|contrario|no coincido|no creo|y si|duda|reto|cuestiona\w*)\b/.test(input)) return 'other';
  return mode === 'mirror' ? 'mirror' : mode === 'challenge' ? 'other' : 'guide';
}

export function withoutProfile(input: string, mode: AutonomyMode): string {
  const angle = localAngle(input,mode);
  if (/\b(?:perfil|sab[e]s de mi|rasgos|cuestionario|fuentes?|historial|citas?)\b/.test(input)) return 'Solo tengo tu mensaje. Podés activar el contexto si querés revisar una respuesta anterior.';
  if (angle === 'practice') return 'Ahora solo tengo tu pregunta. Elegí una acción que puedas probar una vez. ¿Qué te gustaría observar para decidir si vale la pena repetirla?';
  if (angle === 'other') return '¿Qué otra explicación encajaría con lo que pasó? Pensá qué cambiaría si esa explicación fuera cierta.';
  if (angle === 'mirror') return '¿Qué parte de lo que contaste te gustaría conservar tal como la escribiste?';
  if (/\b(?:trabajo|laboral|laburo|empleo|estudi\w*|examen\w*)\b/.test(input)) return 'Para ubicar lo que te preocupa, elegí un momento de ese día. ¿Qué dependía de vos y qué dependía de otra persona?';
  if (/\b(?:decid\w*|decision\w*|elegir|duda\w*)\b/.test(input)) return '¿Entre qué opciones estás eligiendo? ¿Qué sería fácil de cambiar después y qué sería difícil de deshacer?';
  if (/\b(?:hablar|amistad\w*|pareja|familia|amig\w*|vincul\w*)\b/.test(input)) return '¿Qué te gustaría que la otra persona entienda? Podés empezar por una frase que dirías en esa conversación.';
  return 'Ahora solo tengo tu mensaje. ¿Qué pasó la última vez que te encontraste en una situación parecida?';
}

/** A lookup across prepared topics, never an interpretation of free writing. */
export function guidedTopic(message: string) {
  if (needsPause(message)) return 'pause';
  const input = plain(message);
  if (/\b(?:cuestionario|bfi|big five|promedio|calculo|puntaje|puntos)\b/.test(input)) return 'report';
  if (/\b(?:que relacionaste|que comparaste|como llegaste|que usaste|que elegi|como lo sabes)\b/.test(input)) return 'why';
  if (/\b(?:que (?:puedo|podria) probar|como seria|que (?:puedo|podria) intentar)\b/.test(input)) return 'practice';
  if (/\b(?:otra hipotesis|algo distinto|otro motivo|otra interpretacion)\b/.test(input)) return 'other';
  const angle = localAngle(input, 'guide');
  return angle === 'guide' ? 'unknown' : angle;
}
