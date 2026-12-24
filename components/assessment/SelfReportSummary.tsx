import { WorkspaceLink as Link } from '@/components/layout/WorkspaceLink';
import { ArrowRight } from '@phosphor-icons/react/dist/ssr';
import { aspectNames } from '@/lib/assessment/answer-highlights';
import { BFI2S_ATTRIBUTION, BFI2S_DOMAINS, BFI2S_SOURCE } from '@/lib/assessment/bfi2s';
import { LocalReflection } from './LocalReflection';
import { ResponseGroup } from './ResponseGroup';
import type { BigFiveSelfReport } from '@/types';
import { formatDateEs } from '@/lib/utils';
import styles from './Scores.module.css';

function Scores({ report, localOnly }: { report: BigFiveSelfReport; localOnly: boolean }) {
  return (
    <>
      <p className={styles.stamp}>Big Five · 30 respuestas · {formatDateEs(report.completedAt)} · sin IA</p>
      <div className={styles.scores}>
        {BFI2S_DOMAINS.map(domain => <ResponseGroup key={domain.key} domain={domain.key} answers={report.answers} />)}
      </div>
      <div className={styles.notes}>
        <details><summary>Cómo se arma cada tarjeta</summary>
          <p>Cada una resume hasta dos ejemplos en palabras sencillas. Priorizamos las respuestas más definidas y, si las hay, las que apuntan en sentidos distintos. Si elegiste siempre la opción neutral, lo indicamos.</p>
          <p>El promedio incluye las seis respuestas. La IA no interviene en la selección ni en la cuenta.</p>
          <p>El 1 representa menor presencia declarada y el 5, mayor presencia. Por ejemplo, un 4 en «Hábitos y tareas» significa que te describiste con mayor tendencia a organizarte y sostener lo que empezás. Ese 4 resume tus respuestas a seis frases. No es un porcentaje.</p>
          <p>Cada cifra resume cómo te describiste. No es una nota, un diagnóstico ni una comparación con otras personas.</p>
        </details>
        {localOnly ? <LocalReflection /> : <details><summary>Elegí una pregunta para llevarlo a tu día</summary>
          {BFI2S_DOMAINS.map(domain => <p key={domain.key}><strong>{aspectNames[domain.key]}.</strong> {domain.question}</p>)}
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
      <h2 id="self-report-heading">{report ? <>Así te <b>describiste</b></> : <>¿Cómo <b>te describís?</b></>}</h2>
      {report ? <Scores report={report} localOnly={localOnly} /> : (
        <>
          <p>30 frases sobre qué te da curiosidad, cómo te organizás y cómo te relacionás. Al final ves cinco aspectos, qué marcaste en cada uno y la cuenta completa. La IA no interviene.</p>
          <Link className="act" href="/assessment">Completar mi cuestionario <ArrowRight size={18} aria-hidden="true" /></Link>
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
