// Ordinary conditions to vary in a small trial. These are editorial choices,
// not measured traits, diagnostic categories, or a scoring instrument.
export const comparisonFactors = {
  fecha: 'reservar un momento concreto',
  tiempo: 'tener suficiente tiempo',
  ritmo: 'poder ir a tu ritmo',
  lugar: 'elegir dónde hacerlo',
  compania: 'contar con compañía',
  confianza: 'conocer bien a la otra persona',
  privacidad: 'poder mantenerlo en privado',
  mostrar: 'decidir cuándo mostrar lo que hacés',
  apoyo: 'tener a quién pedir ayuda',
  escucha: 'que alguien te escuche',
  mirada: 'recibir otro punto de vista',
  acuerdo: 'ponerse de acuerdo de antemano',
  responsabilidades: 'cómo se reparten las tareas',
  criterio: 'saber cuándo darlo por terminado',
  informacion: 'contar con más información',
  herramientas: 'tener los materiales a mano',
  preparacion: 'poder prepararte antes',
  primer_paso: 'tener claro por dónde empezar',
  esfuerzo: 'el esfuerzo que requiere',
  energia: 'la energía que tenés en ese momento',
  descanso: 'haber tenido tiempo para descansar',
  atencion: 'poder concentrarte sin interrupciones',
  interes: 'las ganas de hacerlo',
  novedad: 'probar algo nuevo',
  practica: 'haberlo intentado antes',
  rutina: 'tener una costumbre que lo facilite',
  autonomia: 'poder elegir cómo hacerlo',
  compromiso: 'haber dado tu palabra',
  prioridad: 'qué otras cosas compiten por tu tiempo',
  expectativas: 'lo que esperan otras personas',
  sentido: 'cuánto te importa el resultado',
  margen: 'poder cambiar de idea',
  riesgo: 'qué pasaría si algo sale mal',
  reconocerse: 'sentir que la decisión va con vos',
} as const;

export function comparisonLabel(key: string) {
  return Object.hasOwn(comparisonFactors, key)
    ? comparisonFactors[key as keyof typeof comparisonFactors] : null;
}
