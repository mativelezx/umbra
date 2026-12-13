import { answerHighlights, aspectNames } from '@/lib/assessment/answer-highlights';
import { formatMean } from '@/components/assessment/meanText';
import { InkSeal } from '@/components/ui/InkSeal';
import { BrandMark } from '@/components/layout/BrandMark';
import { BrandWordmark } from '@/components/layout/BrandWordmark';
import { ReadingArt } from '@/components/dashboard/ReadingArt';
import { LivingInk } from '@/components/motion/LivingInk';
import Image from 'next/image';
import { ActivityIllustration } from '@/components/plan/ActivityIllustration';
import { Compass, ListChecks, ChatCircle, HandHeart, Waves, Eye, PencilLine, ArrowRight, Question, Sparkle } from '@phosphor-icons/react/dist/ssr';
import { SectionedNarrative } from '@/components/dashboard/SectionedNarrative';
import { ExplainedText } from '@/components/ui/ExplainedText';
import { GLOSSARY, JUNG_CONTEXT } from '@/lib/knowledge/glossary';
import { extractPerDimensionStatus } from '@/lib/profile/dimension-display';
import { formatDateEs } from '@/lib/utils';
import { BFI2S_ATTRIBUTION, BFI2S_DOMAINS, BFI2S_SOURCE, extractSelfReport } from '@/lib/assessment/bfi2s';
import { ARCHETYPE_INFO, type BigFive, type JungFunctions, type ReportExportData } from '@/types';
import { InterviewPage, type interviewForReport } from './InterviewPage';

const seals = { openness: 'dawn', conscientiousness: 'peak', extraversion: 'flight', agreeableness: 'leaf', neuroticism: 'water' } as const;

const DIMENSIONS: Array<{ key: keyof BigFive; name: string; meaning: string; question: string; icon: typeof Compass }> = [
  { key: 'openness', name: 'Apertura', meaning: 'Curiosidad por las ideas, la imaginación y las experiencias nuevas.', question: '¿Qué te dio curiosidad últimamente?', icon: Compass },
  { key: 'conscientiousness', name: 'Responsabilidad', meaning: 'Formas de organizarse, sostener tareas y planificar.', question: '¿Qué te ayuda a sostener una tarea?', icon: ListChecks },
  { key: 'extraversion', name: 'Extraversión', meaning: 'Tendencias de participación social, actividad y expresión.', question: '¿Cómo elegís compartir tiempo con otros?', icon: ChatCircle },
  { key: 'agreeableness', name: 'Amabilidad', meaning: 'Formas de cooperar, confiar y considerar a otras personas.', question: '¿Cómo buscás acuerdos sin dejarte de lado?', icon: HandHeart },
  { key: 'neuroticism', name: 'Sensibilidad', meaning: 'Tendencias de respuesta ante el estrés y las emociones difíciles.', question: '¿Qué situaciones te movilizan?', icon: Waves },
];
const FUNCTION_GROUPS: Array<{ title: string; description: string; codes: Array<keyof JungFunctions>; question: string }> = [
  { title: 'Cómo mirás lo que pasa.', description: 'Sensación e intuición: en esta teoría son formas de prestar atención a experiencias, recuerdos y posibilidades.', codes: ['Se', 'Si', 'Ne', 'Ni'], question: 'Pensá en algo que pasó hoy. ¿Qué notaste primero: un detalle, un recuerdo, una posibilidad o una conexión?' },
  { title: 'Cómo considerás una decisión.', description: 'Pensamiento y sentimiento: en esta teoría describen criterios para considerar una decisión. Sentimiento se refiere a valores, no a cuánta emoción sentís.', codes: ['Te', 'Ti', 'Fe', 'Fi'], question: 'Recordá una decisión reciente. ¿Qué pesó más para vos: los pasos, la coherencia, un acuerdo o un valor personal?' },
];

/** One fixed-width print composition; never omits saved narrative or plan content. */
export function ReportContent({ data, active = 'cover', playback = 'reduced', interview }: {
  data: ReportExportData;
  interview?: ReturnType<typeof interviewForReport>;
  active?: string;
  playback?: 'running' | 'paused' | 'reduced';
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
  const renderAction = (action: NonNullable<ReportExportData['plan']>['areas'][number]['actions'][number]) => <div key={action.id} className="pdf-action pdf-keep"><div className="pdf-action-opening"><ActivityIllustration title={action.title} completed={0} total={0} /><div><h4>{action.title}</h4><p><ExplainedText text={action.description} document /></p></div></div><ul>{action.microGoals.map((goal, i) => <li key={i}><span className="pdf-checkbox" aria-hidden="true" /><span><ExplainedText text={goal.text} document /></span></li>)}</ul></div>;
  return <>
    <div data-current={active === 'cover' || undefined} className="pdf-cover pdf-section">
      <div className="pdf-brand" role="img" aria-label="umbra"><BrandMark /><BrandWordmark /></div>
      <h1>{firstName ? `${firstName},` : 'Tu historia,'}<br />esta lectura<br />es para explorar.</h1>
      <p className="pdf-cover-deck">Lo que compartiste, en un solo lugar.<br />Con espacio para tus propias notas.</p>
      <div className="pdf-cover-visual">
        <Image unoptimized priority src="/sierras/libro.webp" alt="" width={1536} height={1024} />
        {active === 'cover' && <LivingInk art="libro" motion={playback} />}
      </div>
      <div className="pdf-cover-meta"><strong>{data.userName ?? 'Tu cuaderno personal'}</strong><span>{formatDateEs(new Date())}</span></div>
      <div className="pdf-contents">
        <span><ListChecks size={18} />{selfReport ? 'Tu cuestionario' : 'El cuestionario'}</span>
        <ArrowRight size={16} /><span><Eye size={18} />{data.narrative ? 'Tu lectura' : 'Miradas simbólicas'}</span>
        <ArrowRight size={16} /><span><PencilLine size={18} />{data.plan ? 'Un paso posible' : 'Tus notas'}</span>
      </div>
      {example && <p className="pdf-note">Ejemplo local con datos ficticios. No representa un análisis real.</p>}
      <div className="pdf-footer"><p>Generado por Umbra · TFG Ingeniería en Software, Universidad Siglo 21.</p><p>Umbra no es terapia ni diagnóstico. No uses esta lectura para tomar decisiones clínicas.</p><p>Si estás en crisis: 135 (CABA y GBA) · 911 · 0800-999-0091 (Argentina, 24 horas).</p></div>
    </div>

    {selfReport && <div data-current={active === 'scores' || undefined} className="pdf-section pdf-self-report">
      <div className="pdf-section-heading pdf-ink-heading"><PencilLine size={46} weight="thin" /><h2>Así te describiste</h2><p>Cuestionario Big Five · BFI-2-S en español · {formatDateEs(new Date(selfReport.completedAt))}</p></div>
      <p>Cada tarjeta resume hasta dos respuestas en palabras sencillas. Para el promedio se usan las seis frases del aspecto, según la clave del cuestionario.</p>
      <div className="pdf-dimensions">{BFI2S_DOMAINS.map(domain => {
        const examples = answerHighlights(selfReport.answers, domain.key);
        return <div className="pdf-dimension pdf-keep" key={domain.key}>
          <InkSeal size={32} motif={seals[domain.key]} />
          <div><h4>{aspectNames[domain.key]}</h4><p>{examples.text}</p>
            <p className="pdf-reflection-question">{examples.items.length === 2 ? 'Frases ' + examples.items.join(' y ') : examples.items.length ? 'Frase ' + examples.items[0] : 'Las seis frases'}</p></div>
          <div className="pdf-mean"><span>{domain.label}</span><span>Promedio · {formatMean(selfReport.scores[domain.key])}</span></div>
        </div>;
      })}</div>
      <p className="pdf-note">Escala de 1 a 5. Un promedio más alto indica mayor presencia de esa tendencia en tus respuestas. No es una nota ni un percentil. La IA no interviene en este cálculo.</p>
      <p className="pdf-note">{BFI2S_ATTRIBUTION} Fuente: <a href={BFI2S_SOURCE}>formulario y clave originales del Colby Personality Lab</a>.</p>
    </div>}

    {!selfReport && <div data-current={active === 'scores' || undefined} className="pdf-section pdf-self-report">
      <div className="pdf-section-heading"><ListChecks size={40} aria-hidden="true" /><h2>Tu cuestionario está pendiente.</h2><p>Todavía no respondiste las 30 afirmaciones del BFI-2-S. Por eso este informe no incluye sus cinco resultados. No reemplazamos tus respuestas por una estimación de IA.</p></div>
      <p>Podés completarlo desde tu cuenta y descargar de nuevo el informe. Es opcional: la lectura y las actividades siguen disponibles.</p>
      <p><a href="https://umbra-sigma.vercel.app/assessment">Completar mi cuestionario en Umbra</a></p>
    </div>}

    {interview && <InterviewPage interview={interview} selected={active === 'interview'} />}

    {data.narrative && <div data-current={active === 'reading' || undefined} className="pdf-section pdf-reading">
      <div className="pdf-section-heading"><h2>No necesitás encajar<br />en esta lectura.</h2><p>{example ? 'Esta lectura se escribió para un perfil ficticio.' : 'Este texto se generó con IA a partir de lo que compartiste.'} Puede equivocarse. Vos decidís qué tiene sentido en tu experiencia y qué no.</p></div>
      <div className="pdf-reading-guide pdf-keep"><div><Eye size={26} /><strong>Reconocé</strong><p>Subrayá una idea que te resulte cercana.</p></div><div><Question size={26} /><strong>Contrastá</strong><p>Buscá un ejemplo real. También vale disentir.</p></div><div><PencilLine size={26} /><strong>Elegí</strong><p>Quedate con una pregunta para seguir pensando.</p></div></div>
      <div className="pdf-archetype pdf-keep"><ReadingArt chapter={3} /><div><h3>{info.name}</h3><p>{info.description}</p>{secondaryName && <p>Figura secundaria: {secondaryName}</p>}<p className="pdf-note">Una imagen para acompañar la lectura: el arquetipo es una figura simbólica elegida por IA. No es tu identidad, un diagnóstico ni una capacidad medida.</p></div></div>
      <SectionedNarrative content={data.narrative} presentation="document" />
    </div>}

    {FUNCTION_GROUPS.map((group, index) => <div data-current={active === (index ? 'decision' : 'perception') || undefined} className="pdf-section pdf-new-page" key={group.title}>
      <div className="pdf-section-heading pdf-symbol-heading"><div><h2>{group.title}</h2><p>{group.description}</p></div><ReadingArt chapter={index === 0 ? 1 : 3} /></div>
      <p className="pdf-note">Funciones de Jung · guía de lectura. Estas ideas sirven para hacerte preguntas. No miden capacidades ni se calculan a partir del cuestionario. Las letras e / i distinguen una orientación hacia el entorno o hacia la experiencia interna, no si sos sociable o tímido.</p>
      <div className="pdf-function-header"><span>Las siglas, con un ejemplo cotidiano</span></div>
      {group.codes.map(code => <div key={code} className="pdf-function pdf-keep"><span className="pdf-function-code">{code}</span><div><h3>{GLOSSARY[code].name}</h3><p>{GLOSSARY[code].meaning}</p><p className="pdf-function-example"><Sparkle size={14} aria-hidden="true" /><span>Por ejemplo: {GLOSSARY[code].example}</span></p></div></div>)}
      <div className="pdf-prompt pdf-keep"><Question size={26} aria-hidden="true" /><div><strong>Ahora, llevá la idea a tu día.</strong><p>{group.question}</p></div></div>
      <p className="pdf-note">Los ejemplos muestran cómo aplicar una idea a una situación posible. Si un texto guardado usa «alto», «bajo» o «débil», no lo leas como una capacidad o un defecto personal. {JUNG_CONTEXT}</p>
    </div>)}

    {data.plan && <div data-current={active === 'plan' || undefined} className="pdf-section pdf-new-page">
      <div className="pdf-section-heading pdf-ink-heading"><PencilLine size={46} weight="thin" /><h2>De una idea<br />a algo que podés probar.</h2><p>No hace falta hacer todo. Elegí una propuesta que tenga lugar en tu día y adaptala a tu realidad.</p></div>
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
      <div className="pdf-section-heading"><Compass size={40} weight="thin" /><h2>{reportable.length ? 'El análisis de texto, por separado.' : '¿Por qué el análisis de texto no muestra puntajes?'}</h2><p>El aprendizaje automático, o ML, es un modelo que aprende de ejemplos e intenta estimar rasgos de personalidad a partir de lo que escribís. No calcula tu cuestionario.</p></div>
      {uncertain.length > 0 && <><p>Las pruebas todavía no muestran precisión suficiente para darte {reportable.length ? 'todas esas cifras' : 'esos números'}. Es un límite del modelo: no significa que hayas respondido mal ni que tengas un resultado bajo.</p><p className="pdf-note">Sin precisión suficiente: {uncertain.map(dimension => dimension.name).join(', ')}.</p></>}
      {unavailable.length > 0 && <p className="pdf-note">No pudieron evaluarse: {unavailable.map(dimension => dimension.name).join(', ')}. No hay un valor reportado para estas dimensiones.</p>}
      {reportable.length > 0 && <><p>Estas dimensiones cumplen los criterios de evaluación del modelo. Son estimaciones experimentales de 0 a 100, no porcentajes de tu personalidad ni comparaciones con otras personas.</p><div className="pdf-dimensions">{reportable.map(dimension => <div key={dimension.key} className="pdf-dimension pdf-keep"><dimension.icon size={26} weight="light" aria-hidden="true" /><div><h4>{dimension.name}</h4><p>{dimension.meaning}</p></div><span>{data.profile.bigFive[dimension.key]} / 100</span></div>)}</div></>}
      <div className="pdf-callout pdf-keep"><strong>¿Qué podés hacer con Umbra?</strong><p>{selfReport ? 'Tu cuestionario ya tiene un resultado calculado con tus respuestas. Podés usarlo para reflexionar, contrastar la lectura de IA y elegir una actividad. No depende de estas estimaciones.' : 'Podés completar el cuestionario en Umbra para ver cómo te describís en cinco aspectos. También podés explorar la lectura y las actividades sin completarlo.'}</p></div>
      <p className="pdf-note">No mezclamos los puntajes del cuestionario con el ML ni usamos tus respuestas para entrenarlo. Las actividades son propuestas para explorar, no soluciones de eficacia comprobada para tu perfil.</p>
    </div>

    <div data-current={active === 'notes' || undefined} className="pdf-section pdf-new-page pdf-personal-notes">
      <div className="pdf-section-heading pdf-symbol-heading"><div><h2>Lo importante<br />lo escribís vos.</h2><p>Podés volver a estas preguntas otro día. Tu respuesta no tiene que ser perfecta ni coincidir con el informe.</p></div><ReadingArt chapter={4} /></div>
      {['Una idea que reconozco en mi experiencia', 'Algo con lo que no coincido o quiero revisar', 'Un paso pequeño que elijo probar'].map(prompt => <div className="pdf-notes pdf-keep" key={prompt}><h3>{prompt}</h3><div /><div /><div /></div>)}
      <div className="pdf-closing pdf-keep"><BrandMark /><p>Esta lectura no tiene la última palabra.<br /><strong>Tu experiencia también cuenta.</strong></p></div>
      <p className="pdf-note">Estas notas quedan en el papel. No se envían a Umbra ni cambian tus datos en la app.</p>
    </div>

  </>;
}
