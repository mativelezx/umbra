import { answerHighlights, aspectNames } from '@/lib/assessment/answer-highlights';
import { formatMean } from '@/components/assessment/meanText';
import { aspectFigures } from '@/components/assessment/aspect-figures';
import { BrandMark } from '@/components/layout/BrandMark';
import { BrandWordmark } from '@/components/layout/BrandWordmark';
import { activityIllustration } from '@/components/plan/activity-illustration';
import { Compass, ListChecks, ChatCircle, HandHeart, Waves, Eye, PencilLine, Question, Sparkle } from '@phosphor-icons/react/dist/ssr';
import { SectionedNarrative } from '@/components/dashboard/SectionedNarrative';
import { ExplainedText } from '@/components/ui/ExplainedText';
import { GLOSSARY, JUNG_CONTEXT } from '@/lib/knowledge/glossary';
import { extractPerDimensionStatus } from '@/lib/profile/dimension-display';
import { formatDateEs } from '@/lib/utils';
import { BFI2S_ATTRIBUTION, BFI2S_DOMAINS, BFI2S_SOURCE, extractSelfReport } from '@/lib/assessment/bfi2s';
import { ARCHETYPE_INFO, type BigFive, type JungFunctions, type ReportExportData } from '@/types';
import { InterviewPage, type interviewForReport } from './InterviewPage';
import { Figure, PageHeading } from './PageHeading';

const DIMENSIONS: Array<{ key: keyof BigFive; meaning: string; question: string; icon: typeof Compass }> = [
  { key: 'openness', meaning: 'Curiosidad por las ideas, la imaginación y las experiencias nuevas.', question: '¿Qué te dio curiosidad últimamente?', icon: Compass },
  { key: 'conscientiousness', meaning: 'Formas de organizarse, sostener tareas y planificar.', question: '¿Qué te ayuda a sostener una tarea?', icon: ListChecks },
  { key: 'extraversion', meaning: 'Tendencias de participación social, actividad y expresión.', question: '¿Cómo elegís compartir tiempo con otros?', icon: ChatCircle },
  { key: 'agreeableness', meaning: 'Formas de cooperar, confiar y considerar a otras personas.', question: '¿Cómo buscás acuerdos sin dejarte de lado?', icon: HandHeart },
  { key: 'neuroticism', meaning: 'Tendencias de respuesta ante el estrés y las emociones difíciles.', question: '¿Qué situaciones te movilizan?', icon: Waves },
];
const FUNCTION_GROUPS: Array<{ title: string; description: string; codes: Array<keyof JungFunctions>; question: string }> = [
  { title: 'Cómo mirás lo que pasa.', description: 'Sensación e intuición: en esta teoría son formas de prestar atención a experiencias, recuerdos y posibilidades.', codes: ['Se', 'Si', 'Ne', 'Ni'], question: 'Pensá en algo que pasó hoy. ¿Qué notaste primero: un detalle, un recuerdo, una posibilidad o una conexión?' },
  { title: 'Cómo considerás una decisión.', description: 'Pensamiento y sentimiento: en esta teoría describen criterios para considerar una decisión. Sentimiento se refiere a valores, no a cuánta emoción sentís.', codes: ['Te', 'Ti', 'Fe', 'Fi'], question: 'Recordá una decisión reciente. ¿Qué pesó más para vos: los pasos, la coherencia, un acuerdo o un valor personal?' },
];

/** One fixed-width print composition; never omits saved narrative or plan content. */
export function ReportContent({ data, active = 'cover', interview }: {
  data: ReportExportData;
  interview?: ReturnType<typeof interviewForReport>;
  active?: string;
}) {
  const example = data.profile.id.startsWith('demo-') || process.env.NEXT_PUBLIC_DEMO_MODE === 'true';
  const info = ARCHETYPE_INFO[data.profile.archetype];
  const statuses = extractPerDimensionStatus(data.profile.analysisRaw);
  const selfReport = extractSelfReport(data.profile.analysisRaw);
  const reportable = DIMENSIONS.filter(dimension => statuses[dimension.key] === 'ok');
  const uncertain = DIMENSIONS.filter(dimension => statuses[dimension.key] === 'low_confidence');
  const unavailable = DIMENSIONS.filter(dimension => statuses[dimension.key] === 'not_applicable');
  const secondaryName = Object.entries(ARCHETYPE_INFO).find(([key]) => key === data.profile.archetypeSecondary)?.[1].name ?? data.profile.archetypeSecondary;
  const firstName = data.userName?.trim().split(/\s+/)[0];
  const renderAction = (action: NonNullable<ReportExportData['plan']>['areas'][number]['actions'][number]) => <div key={action.id} className="pdf-action pdf-keep"><div className="pdf-action-opening"><Figure name={activityIllustration(action.title)} size={72} /><div><h4>{action.title}</h4><p><ExplainedText text={action.description} document /></p></div></div><ul>{action.microGoals.map((goal, i) => <li key={i}><span className="pdf-checkbox" aria-hidden="true" /><span><ExplainedText text={goal.text} document /></span></li>)}</ul></div>;
  return <>
    <div data-current={active === 'cover' || undefined} className="pdf-cover pdf-section">
      <div className="pdf-brand" role="img" aria-label="umbra"><BrandMark /><BrandWordmark /></div>
      <Figure name="printing" size={374} />
      <h1>{firstName && <>{firstName},<br /></>}{firstName ? 'esto' : 'Esto'} es <b>lo que contaste</b><br />y lo que salió de ahí.</h1>
      <p className="pdf-cover-deck">En negro, lo que dijiste vos. En blanco, lo que propone Umbra: puede equivocarse.</p>
      <div className="pdf-cover-meta"><strong>{data.userName ?? 'Tu cuaderno personal'}</strong><span>{formatDateEs(new Date())}</span></div>
      {example && <p className="pdf-note">Ejemplo local con datos ficticios. No representa un análisis real.</p>}
      <div className="pdf-footer"><p>Generado por Umbra · TFG Ingeniería en Software, Universidad Siglo 21.</p><p>Umbra no es terapia ni diagnóstico. No uses esta lectura para tomar decisiones clínicas.</p><p>Si estás en crisis: 135 (CABA y GBA) · 911 · 0800-999-0091 (Argentina, 24 horas).</p></div>
    </div>

    {selfReport && <div data-current={active === 'scores' || undefined} className="pdf-section pdf-self-report">
      <PageHeading figure="answering" yours title={<>Así te <b>describiste</b></>}><p>Cuestionario Big Five · BFI-2-S en español · {formatDateEs(new Date(selfReport.completedAt))}</p></PageHeading>
      <p>Cada tarjeta resume hasta dos respuestas en palabras sencillas. Para el promedio se usan las seis frases del aspecto, según la clave del cuestionario.</p>
      <div className="pdf-dimensions">{BFI2S_DOMAINS.map(domain => {
        const examples = answerHighlights(selfReport.answers, domain.key);
        return <div className="pdf-dimension pdf-keep" key={domain.key}>
          <Figure name={aspectFigures[domain.key]} size={64} />
          <div><h4>{aspectNames[domain.key]}</h4><p>{examples.text}</p>
            <p className="pdf-reflection-question">{examples.items.length === 2 ? 'Frases ' + examples.items.join(' y ') : examples.items.length ? 'Frase ' + examples.items[0] : 'Las seis frases'}</p></div>
          <div className="pdf-mean"><span>{domain.label}</span><span>Promedio · {formatMean(selfReport.scores[domain.key])}</span></div>
        </div>;
      })}</div>
      <p className="pdf-note">Escala de 1 a 5. Un promedio más alto indica mayor presencia de esa tendencia en tus respuestas. No es una nota ni un percentil. La IA no interviene en este cálculo.</p>
      <p className="pdf-note">{BFI2S_ATTRIBUTION} Fuente: <a href={BFI2S_SOURCE} target="_blank" rel="noreferrer">formulario y clave originales del Colby Personality Lab</a>.</p>
    </div>}

    {!selfReport && <div data-current={active === 'scores' || undefined} className="pdf-section pdf-self-report">
      <PageHeading figure="answering" title={<>Tu cuestionario <b>está pendiente.</b></>}><p>Todavía no respondiste las 30 frases del BFI-2-S. Por eso faltan los cinco resultados: no los reemplazamos por una estimación de la IA.</p></PageHeading>
      <p>Podés completarlo desde tu cuenta y descargar de nuevo el informe. Es opcional: la lectura y las actividades siguen disponibles.</p>
      <p><a href={`${(process.env.NEXT_PUBLIC_SITE_URL || 'https://umbra-sigma.vercel.app').replace(/\/$/, '')}/assessment`} target="_blank" rel="noreferrer">Completar mi cuestionario en Umbra</a></p>
    </div>}

    {interview && <InterviewPage interview={interview} selected={active === 'interview'} />}

    {data.narrative && <div data-current={active === 'reading' || undefined} className="pdf-section pdf-reading">
      <PageHeading figure="reading" title={<>Así te lee la IA.</>}><p>{example ? 'Esta lectura se escribió para un perfil ficticio.' : 'La escribió una IA a partir de lo que compartiste.'} Puede equivocarse. Vos decidís qué tiene sentido en tu experiencia y qué no.</p></PageHeading>
      <div className="pdf-reading-guide pdf-keep"><div><Eye size={26} /><strong>Reconocé</strong><p>Subrayá una idea que te resulte cercana.</p></div><div><Question size={26} /><strong>Contrastá</strong><p>Buscá un ejemplo real. También vale disentir.</p></div><div><PencilLine size={26} /><strong>Elegí</strong><p>Quedate con una pregunta para seguir pensando.</p></div></div>
      <div className="pdf-archetype pdf-keep"><Figure name={data.profile.archetype} size={130} wide /><div><h3>{info.name}</h3><p>{info.description}</p>{secondaryName && <p>Segunda figura: {secondaryName}.</p>}<p className="pdf-note">Una imagen para acompañar la lectura: el arquetipo es una figura simbólica elegida por IA. No es tu identidad, un diagnóstico ni una capacidad medida.</p></div></div>
      <SectionedNarrative content={data.narrative} presentation="document" />
    </div>}

    {FUNCTION_GROUPS.map((group, index) => <div data-current={active === (index ? 'decision' : 'perception') || undefined} className="pdf-section pdf-new-page" key={group.title}>
      <PageHeading figure={index ? 'deciding' : 'imagining'} title={group.title}><p>{group.description}</p></PageHeading>
      <p className="pdf-note">Funciones de Jung · guía de lectura. Estas ideas sirven para hacerte preguntas. No miden capacidades ni se calculan a partir del cuestionario. Las letras e / i distinguen una orientación hacia el entorno o hacia la experiencia interna, no si sos sociable o tímido.</p>
      <div className="pdf-function-header"><span>Las siglas, con un ejemplo cotidiano</span></div>
      {group.codes.map(code => <div key={code} className="pdf-function pdf-keep"><span className="pdf-function-code">{code}</span><div><h3>{GLOSSARY[code].name}</h3><p>{GLOSSARY[code].meaning}</p><p className="pdf-function-example"><Sparkle size={14} aria-hidden="true" /><span>Por ejemplo: {GLOSSARY[code].example}</span></p></div></div>)}
      <div className="pdf-prompt pdf-keep"><Question size={26} aria-hidden="true" /><div><strong>Ahora, llevá la idea a tu día.</strong><p>{group.question}</p></div></div>
      <p className="pdf-note">Los ejemplos muestran cómo aplicar una idea a una situación posible. Si un texto guardado usa «alto», «bajo» o «débil», no lo leas como una capacidad o un defecto personal. {JUNG_CONTEXT}</p>
    </div>)}

    {data.plan && <div data-current={active === 'plan' || undefined} className="pdf-section pdf-new-page">
      <PageHeading figure="deciding" title={<>Actividades que salen de <b>lo que contaste.</b></>}><p>Elegí una y cambiala a tu manera. No hace falta hacer todo.</p></PageHeading>
      <p className="pdf-note">{example ? 'Actividades del ejemplo ficticio.' : 'La IA propone las actividades. No son indicaciones terapéuticas.'} Los casilleros son para tus notas en papel. Las marcas de la app se conservan por separado.</p>
      {data.plan.areas.map(area => <section key={area.id} className="pdf-area">
        <div className="pdf-area-lead pdf-keep">
        <div className="pdf-area-heading"><h3>{area.name}</h3></div>
        <p className="pdf-rationale"><strong>Por qué aparece esta propuesta. </strong><ExplainedText text={area.rationale} document /></p>
        {area.actions[0] && renderAction(area.actions[0])}
        </div>
        {area.actions.slice(1).map(renderAction)}
      </section>)}
    </div>}

    <div data-current={active === 'ml' || undefined} className="pdf-section pdf-new-page pdf-ml-appendix">
      <PageHeading figure="wondering" title={reportable.length ? 'El análisis de tu texto, por separado.' : 'Lee lo que escribís. Todavía no alcanza para darte un número.'}><p>Es un modelo propio que aprendió de ejemplos e intenta estimar rasgos de personalidad a partir de un texto. No calcula tu cuestionario.</p></PageHeading>
      {uncertain.length > 0 && <><p>Las pruebas todavía no muestran precisión suficiente para darte {reportable.length ? 'todas esas cifras' : 'esos números'}. Es un límite del modelo: no significa que hayas respondido mal ni que tengas un resultado bajo.</p><p className="pdf-note">Sin precisión suficiente: {uncertain.map(dimension => aspectNames[dimension.key]).join(', ')}.</p></>}
      {unavailable.length > 0 && <p className="pdf-note">No pudieron evaluarse: {unavailable.map(dimension => aspectNames[dimension.key]).join(', ')}. No hay un valor reportado para estas dimensiones.</p>}
      {reportable.length > 0 && <><p>Estas dimensiones cumplen los criterios de evaluación del modelo. Son estimaciones experimentales de 0 a 100, no porcentajes de tu personalidad ni comparaciones con otras personas.</p><div className="pdf-dimensions">{reportable.map(dimension => <div key={dimension.key} className="pdf-dimension pdf-keep"><dimension.icon size={26} weight="light" aria-hidden="true" /><div><h4>{aspectNames[dimension.key]}</h4><p>{dimension.meaning}</p></div><span>{data.profile.bigFive[dimension.key]} / 100</span></div>)}</div></>}
      <div className="pdf-callout pdf-keep"><strong>¿Qué podés hacer con Umbra?</strong><p>{selfReport ? 'Tu cuestionario ya tiene un resultado calculado con tus respuestas. Podés usarlo para reflexionar, contrastar la lectura de IA y elegir una actividad. No depende de estas estimaciones.' : 'Podés completar el cuestionario en Umbra para ver cómo te describís en cinco aspectos. También podés explorar la lectura y las actividades sin completarlo.'}</p></div>
      <p className="pdf-note">No mezclamos los puntajes del cuestionario con los del modelo experimental ni usamos tus respuestas para entrenarlo. Las actividades son propuestas para explorar, no soluciones de eficacia comprobada para tu perfil.</p>
    </div>

    <div data-current={active === 'notes' || undefined} className="pdf-section pdf-new-page pdf-personal-notes">
      <PageHeading figure="writing" title={<>Lo importante <b>lo escribís vos.</b></>}><p>Podés volver a estas preguntas otro día. Tu respuesta no tiene que ser perfecta ni coincidir con el informe.</p></PageHeading>
      {['Una idea que reconozco en mi experiencia', 'Algo con lo que no coincido o quiero revisar', 'Un paso pequeño que elijo probar'].map(prompt => <div className="pdf-notes pdf-keep" key={prompt}><h3>{prompt}</h3><div /><div /><div /></div>)}
      <div className="pdf-closing pdf-keep"><BrandMark /><p>Esta lectura no tiene la última palabra.<br /><strong>Tu experiencia también cuenta.</strong></p></div>
      <p className="pdf-note">Estas notas quedan en el papel. No se envían a Umbra ni cambian tus datos en la app.</p>
    </div>

  </>;
}
