import { LegalPage } from '@/components/legal/LegalPage';

const sections = [
  { id: 'responsable', title: 'Quién es responsable', text: [
    'Matías Vélez. TFG de Ingeniería en Software, Universidad Siglo 21 (Córdoba, Argentina).',
  ] },
  { id: 'sin-cuenta', title: 'Cuando elegís «Probar sin cuenta»', text: [
    'El cuestionario público calcula el resultado en la memoria de la pestaña. La aplicación no envía esas respuestas a un servidor, a la IA ni a tu perfil. Al recargar se descartan. Si compartís el dispositivo, elegí «Borrar y salir» al terminar. La carga de la página puede generar registros técnicos del alojamiento.',
  ] },
  { id: 'datos', title: 'Qué guardamos si usás una cuenta', text: [
    'Guardamos tu email, el nombre que elegís, el consentimiento, tus respuestas de escritura y opciones, el perfil generado, las conversaciones y las actividades que uses. Si completás y guardás el cuestionario en tu perfil, se conservan las 30 respuestas y sus cinco promedios. La IA puede recibir esos promedios para nuevas lecturas, actividades y conversaciones. También se registran datos técnicos para auditoría de seguridad, entre ellos la IP seudonimizada con HMAC y el identificador del navegador.',
  ] },
  { id: 'aceptacion', title: 'Por qué podemos guardarlo', text: [
    'El prototipo registra tu aceptación, versión y hash SHA-256 del mismo texto que presenta la pantalla de consentimiento. Las versiones anteriores permanecen en el historial. Estas funciones no acreditan por sí solas cumplimiento integral de la Ley 25.326.',
  ] },
  { id: 'acceso', title: 'Quién tiene acceso', text: [
    'Supabase guarda la cuenta y los datos con políticas de acceso por usuario. El responsable técnico puede acceder para mantenimiento y soporte. Anthropic recibe texto y contexto para onboarding, interpretación, narrativa, chat y actividades; el módulo propio de aprendizaje automático procesa texto para Big Five. El alojamiento web y el envío de emails dependen de la configuración del entorno. Tus textos pueden contener datos identificatorios aunque no enviemos tu nombre en un campo separado.',
    'En esta demostración, Supabase almacena los datos en Oregón, Estados Unidos, y Vercel aloja la web y el servicio ML. Esto implica procesamiento fuera de Argentina. Se probó recuperar una copia de seguridad con dos cuentas ficticias. No se comprobó una copia automática diaria ni se verificaron todas las condiciones efectivas de retención de los proveedores. No se garantiza su borrado inmediato. Usá datos ficticios para la evaluación técnica; no compartas información sensible real.',
  ] },
  { id: 'tiempo', title: 'Cuánto tiempo', text: [
    'Los datos de cuenta se conservan hasta solicitar su eliminación. Las contribuciones de investigación permanecen si no pedís también su purga. Hay tres tareas programadas activas en la base de demostración. La depuración de ciertos datos técnicos a 30 días conserva el autoinforme y el estado ML; no borra automáticamente tus textos de escritura o chat. Se probó la función de depuración, no el transcurso real de 30 días. El borrado puede fallar parcialmente entre servicios: la pantalla informa el error y permite reintentar con un enlace vigente.',
  ] },
  { id: 'derechos', title: 'Tus derechos', text: [
    'Configuración reúne descarga de datos, cambio del nombre visible, participación en investigación y solicitud de eliminación. Otros pedidos se gestionan con el responsable del proyecto. Revisá el alcance y las condiciones completas en el texto de consentimiento antes de aceptar.',
  ] },
  { id: 'limites', title: 'Umbra no es terapia', text: [
    'Este servicio es una herramienta de autoconocimiento. No reemplaza la atención profesional de salud mental. Si estás en crisis, llamá al 135 (Centro de Asistencia al Suicida, CABA y GBA), al 911 o al 0800-999-0091 (urgencias de salud mental en Argentina, las 24 horas).',
  ] },
];

export const metadata = { title: 'Política de privacidad' };

export default function PrivacyPage() {
  return <LegalPage figure="keeping" history={true} phrase={<>Qué se guarda <b>y quién lo ve.</b></>}
    title="Política de privacidad" revision="Revisión del 23 de diciembre de 2026 · demostración académica"
    intro="Acá te explicamos qué información usa Umbra, dónde se guarda, quién tiene acceso y cómo descargarla."
    sections={sections} other={{ href: '/terms', label: 'Términos de uso' }} />;
}
