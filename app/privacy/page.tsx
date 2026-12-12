import Link from 'next/link';

export default function PrivacyPage() {
  return (
    <main className="relative mx-auto max-w-3xl px-6 py-16 md:px-10">
      <Link
        href="/"
        className="font-body text-xs normal-case tracking-normal text-text-3 hover:text-text-1"
      >
        ← Volver
      </Link>
      <h1 className="mt-6 text-balance font-heading font-semibold text-5xl not-italic text-text-1 md:text-6xl">
        Política de privacidad
      </h1>
      <p className="mt-3 font-body text-xs tabular-nums text-text-3">
        Revisión del 12 de diciembre de 2026 · demostración académica
      </p>
      <p className="mt-6 max-w-2xl text-pretty font-body text-base leading-relaxed text-text-2">
        Acá te explicamos qué información usa Umbra, dónde se guarda, quién tiene acceso y cómo descargarla.
      </p>

      <article className="prose prose-invert mt-10 space-y-8 font-body leading-relaxed text-text-2">
        <section>
          <h2 className="font-heading font-semibold text-2xl text-text-1">Quién es responsable</h2>
          <p className="mt-2 text-pretty">
            Matías Vélez. TFG de Ingeniería en Software, Universidad Siglo 21 (Córdoba, Argentina).
          </p>
        </section>

        <section>
          <h2 className="font-heading font-semibold text-2xl text-text-1">Cuando elegís «Probar sin cuenta»</h2>
          <p className="mt-2 text-pretty">
            El cuestionario público calcula el resultado en la memoria de la pestaña. La aplicación no envía esas respuestas a un servidor, a la IA ni a tu perfil. Al recargar se descartan. Si compartís el dispositivo, elegí «Borrar y salir» al terminar. La carga de la página puede generar registros técnicos del alojamiento.
          </p>
        </section>
        <section>
          <h2 className="font-heading font-semibold text-2xl text-text-1">Qué guardamos si usás una cuenta</h2>
          <p className="mt-2 text-pretty">
            Guardamos tu correo, el nombre que elegís, el consentimiento, tus respuestas de escritura y opciones, el perfil generado, las conversaciones y las actividades que uses. Si completás y guardás el cuestionario en tu perfil, se conservan las 30 respuestas y sus cinco promedios. La IA puede recibir esos promedios para nuevas lecturas, actividades y conversaciones. También se registran datos técnicos para auditoría de seguridad, entre ellos la IP seudonimizada con HMAC y el identificador del navegador.
          </p>
        </section>

        <section>
          <h2 className="font-heading font-semibold text-2xl text-text-1">Por qué podemos guardarlo</h2>
          <p className="mt-2 text-pretty">
            El prototipo registra tu aceptación, versión y hash SHA-256 del mismo texto que presenta la pantalla de consentimiento. Las versiones anteriores permanecen en el historial. Estas funciones no acreditan por sí solas cumplimiento integral de la Ley 25.326.
          </p>
        </section>

        <section>
          <h2 className="font-heading font-semibold text-2xl text-text-1">Quién tiene acceso</h2>
          <p className="mt-2 text-pretty">
            Supabase guarda la cuenta y los datos con políticas de acceso por usuario. El responsable técnico puede acceder para mantenimiento y soporte. Anthropic recibe texto y contexto para onboarding, interpretación, narrativa, chat y actividades; el módulo propio de aprendizaje automático procesa texto para Big Five. Hosting y correo dependen de la configuración del entorno. Tus textos pueden contener datos identificatorios aunque no enviemos tu nombre en un campo separado.
          </p>
          <p className="mt-2 text-pretty">
            En esta demostración, Supabase almacena los datos en Oregón, Estados Unidos, y Vercel aloja la web y el servicio ML. Esto implica procesamiento fuera de Argentina. No se han verificado una restauración de respaldo ni todas las condiciones efectivas de retención de los proveedores. No se garantiza su borrado inmediato. Usá datos ficticios para la evaluación técnica; no compartas información sensible real.
          </p>
        </section>

        <section>
          <h2 className="font-heading font-semibold text-2xl text-text-1">Cuánto tiempo</h2>
          <p className="mt-2 text-pretty">
            Los datos de cuenta se conservan hasta solicitar su eliminación. Las contribuciones de investigación permanecen si no pedís también su purga. Hay tres tareas programadas activas en la base de demostración. La depuración de ciertos datos técnicos a 30 días conserva el autoinforme y el estado ML; no borra automáticamente tus textos de escritura o chat. Se probó la función de depuración, no el transcurso real de 30 días. El borrado puede fallar parcialmente entre servicios: la pantalla informa el error y permite reintentar con un enlace vigente.
          </p>
        </section>

        <section>
          <h2 className="font-heading font-semibold text-2xl text-text-1">Tus derechos</h2>
          <p className="mt-2 text-pretty">
            Configuración reúne descarga de datos, cambio del nombre visible, participación en investigación y solicitud de eliminación. Otros pedidos se gestionan con el responsable del proyecto. Revisá el alcance y las condiciones completas en el texto de consentimiento antes de aceptar.
          </p>
        </section>

        <section>
          <h2 className="font-heading font-semibold text-2xl text-text-1">Umbra no es terapia</h2>
          <p className="mt-2 text-pretty">
            Este servicio es una herramienta de autoconocimiento. No reemplaza la atención profesional de salud mental. Si estás en crisis, llamá al 135 (Centro de Asistencia al Suicida, CABA y GBA), al 911 o al 0800-999-0091 (urgencias de salud mental en Argentina, las 24 horas).
          </p>
        </section>
      </article>
    </main>
  );
}
