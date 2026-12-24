import { activeReflection, citeableSources, personalContext, readableAnswer, sourceNames } from '@/lib/profile/context';
import type { ReportExportData } from '@/types';
import { PageHeading } from './PageHeading';

// A report must not recover an expired interview from the stored transcript.
// Use the same bounded, versioned projection that the owner sees in the chat.
export function interviewForReport(profile: ReportExportData['profile']) {
  const context = personalContext(profile);
  const idea = activeReflection(context);
  if (context.interview !== 'available' || !idea || !idea.sources.length) return null;
  const answers = citeableSources(context).filter(source => source.kind !== 'report');
  const linked = idea.sources.map(id => answers.find(answer => answer.id === id)).filter(answer => !!answer);
  if (linked.length !== idea.sources.length) return null;
  return { idea, linked };
}

export function InterviewPage({ interview, selected }: {
  interview: NonNullable<ReturnType<typeof interviewForReport>>; selected: boolean;
}) {
  const { idea, linked } = interview;
  const method = idea.kind === 'model' ? 'La IA propuso una hipótesis a partir de estos fragmentos.'
    : idea.kind === 'comparison' ? 'Una regla de la entrevista relacionó estas dos elecciones.'
    : 'Esta pregunta invita a observar una sola respuesta.';
  return <div data-current={selected || undefined} className="pdf-section pdf-new-page pdf-interview">
    <PageHeading figure="talking" title={idea.question}><p>{method} Podés revisar si se ajusta a tu experiencia.</p></PageHeading>
    <h3>Lo que <b>dijiste</b></h3>
    {linked.map(source => <div key={source.id} className="pdf-source pdf-keep">
      <p>Respuesta {Number(source.id.slice(1))} · {sourceNames[source.kind]}</p>
      <h4>{source.question}</h4>
      <p className="pdf-answer">{readableAnswer(source)}</p>
      {source.note && <p>Tu aclaración: {source.note}</p>}
    </div>)}
    {linked.some(s => s.answer.includes('[…]') || s.note?.includes('[…]')) &&
      <p className="pdf-note">Los puntos entre corchetes indican dónde se acortó un texto.</p>}
    {idea.kind !== 'observation' && <div className="pdf-keep"><h3>Una posible relación</h3><p>{idea.idea}</p></div>}
    {idea.alternative && <div className="pdf-keep"><h3>Otra posibilidad</h3><p>{idea.alternative}</p></div>}
    <div className="pdf-callout pdf-keep"><strong>Qué podés probar</strong><p>{idea.trial}</p></div>
  </div>;
}
