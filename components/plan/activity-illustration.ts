import type { FigureName } from '@/types';

/** One object for each kind of activity. The first match wins, so the people
 * involved come before the place and the place before the tool. An activity
 * nobody foresaw shows a person and their shadow, never an unrelated object. */
const figures: [RegExp, FigureName][] = [
  [/comer|comida|cocin|sabore|alimento|desayun|almuerz/i, 'eating'],
  [/ayuda|deleg|apoyo|agradec|acompañ|favor|mostrar|compartir|juntos|amig[ao]|acordar|invitar|asignar/i, 'helping'],
  [/duda|pregunta (?:que )?surge|preguntas? sin/i, 'wondering'],
  [/conversa|escucha|charla|vínculo|grupo|hablar|pedir|llamar|pregunta|diálogo/i, 'talking'],
  [/camin|paseo|exterior|aire libre|salida|naturaleza|recorrer|esquina|fachada|viaje/i, 'walking'],
  [/journal|escrib|diario|registr|dibu|bocet|versión|nota|escrit|planif|lista|carta|anot|cuaderno/i, 'writing'],
  [/leer|lectura|libro|texto|estudi|curso/i, 'reading'],
  [/decid|decisión|elegir|opci|priori|probar|prueba/i, 'deciding'],
  [/pausa|descans|respir|silencio|calma/i, 'pausing'],
];

export function activityIllustration(title: string): FigureName {
  return figures.find(([words]) => words.test(title))?.[1] ?? 'standing';
}
