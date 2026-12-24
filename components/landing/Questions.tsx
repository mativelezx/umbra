import Link from 'next/link';
import styles from './Landing.module.css';

export function Questions() {
  return <section id="preguntas" className={styles.questions} aria-labelledby="faq-title">
    <h2 id="faq-title">Antes de <b>empezar</b></h2>
    <div>
      <details>
        <summary>¿Qué recibo al terminar?</summary>
        <div><p>Una idea que relaciona dos de tus respuestas, actividades para probar y un chat que conoce lo que contaste. Si querés, una lectura escrita por la IA y un informe en PDF.</p><p>El cuestionario de 30 frases es opcional. Sus cinco promedios los calcula una fórmula, sin IA.</p></div>
      </details>
      <details>
        <summary>¿Dónde interviene la inteligencia artificial?</summary>
        <div><p>Claude, de Anthropic, ayuda a generar preguntas, lecturas, actividades y respuestas del chat. Algunas comparaciones siguen reglas fijas. Siempre podés ver qué respuestas usó, descartar una idea o conversar sin tu historia.</p></div>
      </details>
      <details>
        <summary>¿Es un test de personalidad o una consulta profesional?</summary>
        <div><p>No. Es una herramienta académica para pensar sobre vos. Incluye un cuestionario de personalidad publicado, pero eso no la convierte en una evaluación psicológica.</p><p>No ofrece terapia, diagnósticos ni tipos MBTI. No sirve para decisiones médicas ni para elegir personal. Tampoco se ha demostrado que mejore el bienestar.</p></div>
      </details>
      <details>
        <summary>¿Necesito saber de psicología?</summary>
        <div><p>No. Las preguntas son sobre cosas de todos los días. No hay respuestas correctas ni una personalidad ideal.</p><p>Si te da curiosidad, la <Link href="/guia">guía</Link> cuenta de dónde vienen las ideas, con sus fuentes.</p></div>
      </details>
      <details>
        <summary>¿Qué pasa con lo que escribo?</summary>
        <div><p>Con una cuenta, Supabase guarda tus datos y Anthropic recibe el texto y el contexto necesarios para generar cada respuesta. El modelo experimental también procesa texto. Evitá incluir información privada de otras personas.</p><p>Desde tu cuenta podés descargar todo, retirarte de la investigación o pedir que se borre. El detalle está en la <Link href="/privacy">política de privacidad</Link> y en el consentimiento que revisás antes de empezar.</p></div>
      </details>
    </div>
  </section>;
}
