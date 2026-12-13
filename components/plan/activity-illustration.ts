import type { PrintSubject } from '@/components/ui/PrintSeal';

export function activityIllustration(title: string): PrintSubject {
  if (/camin|paseo|exterior|aire libre|salida|naturaleza|recorrer|esquina|fachada/i.test(title)) return 'walking';
  if (/comer|comida|cocin|sabore|alimento|desayun/i.test(title)) return 'eating';
  if (/retomar|volver al cuaderno|ayuda|deleg|apoyo|asignar|agradec|acompañar|favor|mostrar|compartir|juntos|amiga|amigo/i.test(title)) return 'helping';
  if (/misma esquina|conversa|escucha|charla|vínculo|grupo|hablar|pedir|llamar|pregunta|diálogo/i.test(title)) return 'talking';
  if (/journal|escrib|diario|registr|dibu|bocet|primera versión|nota|escrit|planif|lista|carta|anot/i.test(title)) return 'writing';
  return 'pausing';
}
