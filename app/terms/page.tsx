import { LegalPage } from '@/components/legal/LegalPage';

const sections = [
  { id: 'umbra', title: 'Qué es Umbra', text: [
    'Un prototipo académico de autoconocimiento con escritura, un cuestionario opcional BFI-2-S y actividades de reflexión. El cuestionario calcula promedios a partir de tus respuestas. Por separado, un módulo propio de aprendizaje automático estima Big Five desde texto, pero todavía no tiene evidencia suficiente para mostrar cifras individuales en español. Un proveedor externo de IA redacta la lectura y las propuestas; Jung y los arquetipos se usan como recursos simbólicos, no como mediciones.',
  ] },
  { id: 'limites', title: 'Lo que no es', text: [
    'Umbra no es terapia. No reemplaza atención profesional de salud mental. Si estás en crisis emocional, llamá al 135 (CABA y GBA), al 911 o al 0800-999-0091 (urgencias de salud mental en Argentina, las 24 horas).',
  ] },
  { id: 'uso', title: 'Uso responsable', text: [
    'Necesitás al menos 18 años para usar Umbra. No publiques contenido ilegal, abusivo u ofensivo. No intentes extracción masiva de datos ni ingeniería inversa del sistema.',
  ] },
  { id: 'propiedad', title: 'Propiedad intelectual', text: [
    'Umbra es un Trabajo Final de Grado académico. El código fuente y la base de conocimiento se apoyan en fuentes académicas públicas. Tus textos son tuyos.',
  ] },
  { id: 'garantias', title: 'Sin garantías', text: [
    'El servicio se provee tal cual. No garantizamos que el análisis sea correcto, completo o apropiado para algún fin particular. Es experimental y forma parte de un proyecto académico.',
  ] },
  { id: 'jurisdiccion', title: 'Jurisdicción', text: [
    'Estos términos se rigen por las leyes de la República Argentina. Cualquier disputa se resolverá ante los tribunales ordinarios de la Ciudad de Córdoba.',
  ] },
];

export const metadata = { title: 'Términos de uso' };

export default function TermsPage() {
  return <LegalPage figure="agreeing" history={false} phrase={<>Qué podés esperar <b>y qué no.</b></>}
    title="Términos de uso" revision="Última actualización: 8 de septiembre de 2026"
    intro="Estos términos explican cómo se usa Umbra y qué asumimos cuando entrás. Cortos, en castellano de verdad."
    sections={sections} other={{ href: '/privacy', label: 'Política de privacidad' }} />;
}
