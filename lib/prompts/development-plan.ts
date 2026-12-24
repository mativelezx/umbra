import type { PsychologicalProfile } from '@/types';
import { buildPersonalContext } from './personal-context';
import { personalContext } from '@/lib/profile/context';
import {
  extractPerDimensionStatus,
  quantitativeDimensions,
  BIG_FIVE_KEYS,
} from '@/lib/profile/dimension-display';

export const _promptVersion = 'development-plan-2026-12-22-v7';
const SYSTEM =
  'Sos un guía de reflexión basado en Jung y Big Five. El perfil es experimental y Jung aporta un lenguaje simbólico, no una medición de identidad. No diagnosticás ni indicás tratamientos. Proponés actividades opcionales en español latinoamericano, concretas y practicables, sin prometer resultados. Tu output es JSON estricto.';

export function buildDevelopmentPlanPrompt(profile: PsychologicalProfile): {
  system: string;
  prompt: string;
} {
  const { bigFive, archetype } = profile;
  const available = personalContext(profile).interview === 'available';
  const dimStatus = extractPerDimensionStatus(available ? profile.analysisRaw : undefined);
  const measured = new Set(quantitativeDimensions(dimStatus));
  const bfLine = BIG_FIVE_KEYS.map((k) => {
    const code = k[0].toUpperCase();
    return measured.has(k) && Number.isFinite(bigFive[k])
      ? `${code}=${bigFive[k]} (estimación experimental; no es percentil ni precisión individual validada)`
      : `${code}: sin cifra (${dimStatus[k] === 'not_applicable' ? 'no evaluable' : 'baja confianza'}; no infieras ni inventes rasgos o puntajes de esta dimensión)`;
  }).join(' ');

  const prompt = `${buildPersonalContext(profile)}

## Perfil del usuario

Big Five (solo las dimensiones con cifra pueden citarse como estimaciones experimentales; las demás no permiten inferencias individuales):
${bfLine}

${available ? `Imagen opcional propuesta por otra IA: ${archetype}. No atribuyas cualidades a partir de esa imagen ni la relaciones con las cifras del cuestionario.` : 'No hay una imagen disponible. No inventes ninguna.'}

## Tarea

Si hay una propuesta activa, la primera acción debe permitir contrastarla con la explicación alternativa usando la prueba sugerida y un resultado observable. Ante una sola ocasión, usá su pregunta de observación. Respetá lo que la persona descartó. Si faltan datos, ofrecé actividades generales e indicá esa limitación en cada fundamento. Nunca cites identificadores de registros.

Generá un plan de desarrollo personalizado con EXACTAMENTE 3 áreas de crecimiento, basadas en:

1. Los ejemplos cotidianos, objetivos y preferencias de los textos compartidos: son la base principal. El fundamento debe señalar qué contó la persona, sin inventarlo.
2. El autoinforme BFI-2-S, si está disponible, como referencia declarada por la persona; no demuestra qué actividad le dará resultado. El ML solo aporta dimensiones con cifra reportable, nunca las omitidas.
3. Jung y arquetipos, únicamente como metáforas opcionales; no son debilidades medidas ni causas de comportamiento.

Entregá tres áreas diferentes, con dos actividades por área y dos pasos por actividad. La primera actividad se tiene que poder empezar hoy. Si implica mostrar algo personal o contactar a alguien, dejá la elección en manos de la persona y ofrecé una manera de hacerlo en privado. Respetá estos límites de escritura para la pantalla:
- name. Un tema reconocible de dos a cinco palabras, hasta 44 caracteres.
- rationale. Una frase de hasta 220 caracteres que justifique la propuesta con sus circunstancias concretas. No repitas la descripción de las actividades.
- sources. De uno a tres id de los registros que sostienen el fundamento, escritos igual que en la base personal, por ejemplo "R3". Usá "BFI" solo si te apoyaste en el autoinforme. No cites textos de otra IA ni registros anteriores. Si ningún registro lo sostiene, dejá la lista vacía.
- actions. Dos objetos distintos. En title usá un verbo y un objeto concreto, hasta 44 caracteres. En description escribí una oración de hasta 120 caracteres sobre qué probar o comparar.
- microGoals. Dos objetos, cada uno con su campo text de hasta 120 caracteres. El primero indica una acción y cuándo hacerla. El segundo, qué observar o anotar y en qué momento. Se debe poder reconocer si el paso se cumplió.

## Forma de cada registro (abreviada). Completá exactamente 3 áreas, cada una con 2 acciones y cada acción con 2 pasos.

{
  "areas": [
    {
      "name": "<nombre del área>",
      "rationale": "<por qué esta área>",
      "sources": ["<id>"],
      "actions": [
        {
          "title": "<título>",
          "description": "<qué hacer>",
          "microGoals": [
            { "text": "<micro-objetivo medible>" },
            { "text": "<micro-objetivo medible>" }
          ]
        }
      ]
    }
  ]
}

## Reglas
- Explicá cada sigla la primera vez que aparezca, con palabras comunes y un ejemplo cotidiano. Preferí el nombre comprensible antes que la sigla.
- No cites cifras de funciones Jung en la devolución. Esos pesos son asociaciones internas de IA, no capacidades medidas. No describas a la persona como débil, desconectada del mundo o deficiente a partir de esos pesos.
- Formulá el fundamento como una posibilidad que la persona puede aceptar o descartar, no como una causa demostrada de su comportamiento.
- Acciones realistas que se puedan hacer en 1-4 semanas.
- Micro-objetivos específicos, medibles, con tiempo. NO vagos.
- Tono motivador PERO NO vacío. NO uses "vos podés", "creé en vos", "el límite es el cielo".
- Español latinoamericano (voseo).
- Conectá explícitamente cada área con algún aspecto del perfil.
- Devolvé SOLO JSON, sin markdown, sin comentarios.`;

  return { system: SYSTEM, prompt };
}
