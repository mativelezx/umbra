import type { StepDetail, StepName, StepRow } from '@/types';

/** The same five questions, in the same order, at every step. */
export const STEP_ROWS: readonly (readonly [StepRow, string])[] = [
  ['does', 'Qué hacés'],
  ['goes', 'Adónde va'],
  ['processed', 'Qué se procesa'],
  ['inferred', 'Qué se infiere'],
  ['notInferred', 'Qué no se infiere'],
];

export const STEP_DETAILS: Record<StepName, StepDetail> = {
  consent: {
    does: 'Leés qué se guarda y aceptás.',
    goes: 'A la base de datos de Umbra, junto a tu cuenta.',
    processed: 'El código comprueba tu cuenta y registra que aceptaste.',
    inferred: 'Nada.',
    notInferred: 'Cómo sos. Umbra todavía no te conoce.',
  },
  interview: {
    does: 'Contestás ocho preguntas: en seis elegís u ordenás y en dos escribís.',
    goes: 'A tu carpeta, en la base de datos de Umbra.',
    processed: 'Claude revisa si en lo que escribís hay señales de riesgo y elige la última pregunta, entre ocho ya redactadas.',
    inferred: 'Nada todavía.',
    notInferred: 'Tu personalidad. No es un test y no hay respuestas correctas.',
  },
  imported: {
    does: 'Pegás un texto que otra IA escribió sobre vos y contestás tres preguntas.',
    goes: 'A tu carpeta, marcado como ajeno.',
    processed: 'Claude revisa si hay señales de riesgo y elige la última de las tres preguntas, entre varias ya redactadas.',
    inferred: 'Nada todavía.',
    notInferred: 'No se toma como palabra tuya ni se cita como tal.',
  },
  analysis: {
    does: 'Esperás a que termine el análisis.',
    goes: 'Las ocho respuestas, a Claude. Las que escribiste, también al modelo propio de Umbra.',
    processed: 'Claude interpreta. El modelo propio estima cinco números.',
    inferred: 'Una figura, que vas a ver como metáfora, y a veces una idea que une dos respuestas. Los pesos de Jung y los cinco números quedan guardados y no aparecen en pantalla.',
    notInferred: 'Ni un diagnóstico ni un tipo de personalidad.',
    concludes: true,
  },
  questionnaire: {
    does: 'Marcás treinta frases del 1 al 5.',
    goes: 'A tu carpeta. A Claude le llegan los cinco promedios, no las treinta respuestas.',
    processed: 'El código da vuelta las frases escritas al revés, suma y divide. Sin IA.',
    inferred: 'Nada: es una cuenta.',
    notInferred: 'Si está bien o mal, ni cómo sos frente a otras personas.',
  },
  reading: {
    does: 'Pedís tu lectura con un botón.',
    goes: 'Una copia de la entrevista y de los cinco promedios viaja a Claude.',
    processed: 'Claude escribe cinco capítulos. El código controla que llegue completa; no verifica citas.',
    inferred: 'Explicaciones posibles de lo que contaste.',
    notInferred: 'Quién sos. Es una propuesta: si no te reconocés, dejala de lado.',
    concludes: true,
  },
  chat: {
    does: 'Preguntás y elegís si se usa tu historia.',
    goes: 'A Claude: tu mensaje solo, o con una copia de tu carpeta.',
    processed: 'Claude revisa el riesgo y después contesta. El código comprueba que cada cita exista.',
    inferred: 'Un consejo, con lo que Claude tiene a la vista.',
    notInferred: 'Nada nuevo para tu perfil. La charla se guarda y no lo cambia.',
    concludes: true,
  },
  activities: {
    does: 'Elegís una y marcás los pasos que hiciste.',
    goes: 'La marca queda en tu cuenta.',
    processed: 'Claude las propone. El código comprueba que las respuestas citadas existan.',
    inferred: 'Qué paso podría servirte.',
    notInferred: 'Que te vaya a servir: eso no se midió.',
    concludes: true,
  },
};
