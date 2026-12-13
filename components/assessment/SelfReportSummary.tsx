import { WorkspaceLink as Link } from '@/components/layout/WorkspaceLink';
import { ArrowRight } from '@phosphor-icons/react/dist/ssr';
import { BFI2S_ATTRIBUTION, BFI2S_DOMAINS, BFI2S_SOURCE } from '@/lib/assessment/bfi2s';
import { LocalReflection } from './LocalReflection';
import { ResponseGroup } from './ResponseGroup';
import type { BigFiveSelfReport } from '@/types';
import { formatDateEs } from '@/lib/utils';
import styles from './Scores.module.css';

function Scores({ report, localOnly }: { report: BigFiveSelfReport; localOnly: boolean }) {
  return (
    <>
      <p className={styles.stamp}>Big Five · 30 respuestas · {formatDateEs(report.completedAt)}</p>
      <p className={styles.instruction}>Abrí cada tarjeta para ver las seis respuestas y cómo se calcula el promedio.</p>
      <div className={styles.scores}>
        {BFI2S_DOMAINS.map(domain => <ResponseGroup key={domain.key} domain={domain.key} answers={report.answers} />)}
      </div>
      <div className={styles.notes}>
        <details><summary>Cómo se arma cada tarjeta</summary>
          <p>La tarjeta resume hasta dos ejemplos en palabras sencillas. Priorizamos las respuestas más definidas y, si las hay, mostramos respuestas que apuntan en sentidos distintos. Si elegiste siempre la opción neutral, lo indicamos.</p>
          <p>El promedio incluye las seis respuestas. La IA no interviene en la selección ni en la cuenta.</p>
          <p>El 1 representa menor presencia declarada y el 5, mayor presencia. Por ejemplo, un 4 en responsabilidad significa que te describiste con mayor tendencia a organizarte y sostener tareas. Ese 4 describe tus respuestas a seis frases. No equivale a un 80 % de responsabilidad.</p>
          <p>Cada cifra resume cómo te describiste. No es una nota, un diagnóstico ni una comparación con otras personas.</p>
        </details>
        {localOnly ? <LocalReflection /> : <details><summary>Elegí una pregunta para llevarlo a tu día</summary>
          {BFI2S_DOMAINS.map(domain => <p key={domain.key}><strong>{domain.label}.</strong> {domain.question}</p>)}
          <p>Estas preguntas son invitaciones generales. Su eficacia para tu perfil no está comprobada.</p>
          <Link href="/plan">Ver mis actividades</Link>
        </details>}
      </div>
      <p className={styles.limit}>{localOnly ? 'Podés volver a las frases y cambiar una elección. El cálculo resume tus respuestas de hoy y puede cambiar si respondés en otro momento.' : 'Tus respuestas describen cómo te ves. No demuestran que el modelo de texto acierte ni que la interpretación de la IA sea correcta.'}</p>
    </>
  );
}

export function SelfReportSummary({ report, showRetake = true, localOnly = false }: { report: BigFiveSelfReport | null; showRetake?: boolean; localOnly?: boolean }) {
  return (
    <section className={styles.summary} aria-labelledby="self-report-heading" data-state={report ? 'complete' : 'empty'}>
      <h2 id="self-report-heading">{report ? 'Así te describiste' : '¿Cómo te describís?'}</h2>
      {report ? <Scores report={report} localOnly={localOnly} /> : (
        <>
          <p>¿Qué te da curiosidad? ¿Cómo te organizás y te relacionás? El modelo Big Five reúne estas tendencias en cinco aspectos.</p>
          <p>Respondé 30 afirmaciones y explorá una tarjeta por tema. En cada una podés ver qué marcaste y cómo se hizo el cálculo. La IA no interviene en los promedios.</p>
          <Link className={styles.action} href="/assessment">Completar mi cuestionario <ArrowRight size={18} aria-hidden="true" /></Link>
          <p className={styles.limit}>Es opcional. También podés abrir «Tu lectura» o elegir una actividad.</p>
        </>
      )}
      <div className={styles.sources}>
        <details><summary>Fuente y alcance del cuestionario</summary>
          <p>{BFI2S_ATTRIBUTION}</p><a href={BFI2S_SOURCE} target="_blank" rel="noreferrer">Consultar preguntas y clave originales</a>
          <p>La adaptación publicada aporta respaldo al instrumento. No demuestra por sí sola la validez de esta administración web ni del prototipo Umbra.</p>
        </details>
        {report && showRetake && <Link href="/assessment">Volver a responder el cuestionario <ArrowRight size={16} aria-hidden="true" /></Link>}
      </div>
    </section>
  );
}
