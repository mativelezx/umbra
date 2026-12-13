import { ArrowsSplit } from '@phosphor-icons/react/dist/ssr';
import { activeReflection, citeableSources, personalContext, sourceNames } from '@/lib/profile/context';
import type { ReportExportData } from '@/types';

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
    <div className="pdf-section-heading pdf-keep">
      <ArrowsSplit size={38} weight="light" />
      <p className="pdf-eyebrow">Tu entrevista</p>
      <h2>{idea.question}</h2>
      <p>{method} Podés revisar si la propuesta se ajusta a tu experiencia.</p>
    </div>
    {linked.map(source => <div key={source.id} className="pdf-source pdf-keep">
      <p className="pdf-eyebrow">Respuesta {Number(source.id.slice(1))} · {sourceNames[source.kind]}</p>
      <h4>{source.question}</h4>
      <p>{source.answer}</p>
      {source.note && <p><strong>Tu aclaración</strong><br />{source.note}</p>}
    </div>)}
    {linked.some(s => s.answer.includes('[…]') || s.note?.includes('[…]')) &&
      <p className="pdf-note">Los puntos entre corchetes indican dónde se acortó un texto.</p>}
    {idea.kind !== 'observation' && <div className="pdf-keep"><h3>Una posible relación</h3><p>{idea.idea}</p></div>}
    {idea.alternative && <div className="pdf-keep"><h3>Otra posibilidad</h3><p>{idea.alternative}</p></div>}
    <div className="pdf-callout pdf-keep"><strong>Qué podés probar</strong><p>{idea.trial}</p></div>
  </div>;
}
