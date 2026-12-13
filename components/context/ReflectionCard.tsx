'use client';

import { useId } from 'react';
import { ArrowsSplit, ArrowUUpLeft, CaretDown, Check, Eye, Footprints, X } from '@phosphor-icons/react';
import type { PersonalContext, ReflectionReview } from '@/types';
import { ReflectionDetails } from './ReflectionDetails';
import { SourceList } from './SourceList';
import { portraitLinkTitle } from '@/lib/profile/portrait-links';
import styles from './Context.module.css';

const options = [
  { value: 'explore', text: 'Me sirve', icon: Check },
  { value: 'known', text: 'Ya lo sabía', icon: Eye },
  { value: 'dismissed', text: 'No me representa', icon: X },
] as const;

const explanations = {
  model: 'La IA propuso esta relación. Umbra comprobó que los fragmentos citados estén en las respuestas. La interpretación puede equivocarse.',
  comparison: 'Umbra cruzó la opción que elegiste sobre las dos ocasiones con la diferencia que te interesa. La pregunta y la prueba siguen una regla de la entrevista.',
  observation: 'Elegiste trabajar con una ocasión. Esta pregunta te ayuda a reunir otro ejemplo si más adelante querés comparar.',
};

export function ReflectionCard({ context, onReview, busy, error, example = false, compact = false, workspace = false }: {
  context: PersonalContext;
  onReview: (value: ReflectionReview) => void;
  busy?: boolean;
  error?: string;
  example?: boolean;
  compact?: boolean;
  workspace?: boolean;
}) {
  const heading = useId();
  const info = useId();
  const r = context.reflection;
  if (!r) return null;
  const dismissed = r.review === 'dismissed';
  const known = r.review === 'known';
  const single = r.kind === 'observation';
  const linkTitle = r.kind === 'comparison' ? portraitLinkTitle(r, context.sources) : null;
  const sources = r.sources.map(id => context.sources.find(source => source.id === id)).filter(item => !!item);
  const evidence = <>
    <p>{linkTitle === 'Decidir hoy' ? 'Umbra toma la primera prioridad que ordenaste y la frase que elegiste. La regla no interpreta el dibujo ni mide tu personalidad.' : linkTitle ? 'Una regla de Umbra relaciona estas dos elecciones y propone una pregunta. No interviene una IA en este cruce.' : explanations[r.kind]}</p>
    <SourceList sources={sources} />
    <p>Estas respuestas sirven para pensar la situación. No miden un rasgo ni prueban qué la causó.</p>
  </>;
  return <section className={styles.reading} data-workspace={workspace || undefined} aria-labelledby={heading} aria-busy={busy}>
    {!compact && <div className={styles.kicker}>
      <ArrowsSplit size={19} aria-hidden="true" />
      {dismissed ? 'Tu decisión' : single ? 'Una ocasión' : r.kind === 'model' ? 'Una hipótesis de la IA' : linkTitle ?? 'Dos ocasiones'}
    </div>}
    <h2 id={heading}>{dismissed ? 'Dejamos esta idea afuera.' : workspace ? r.question : known ? 'Una pregunta para ir un poco más allá' : single ? r.question : r.idea}</h2>
    {dismissed ? <p>El chat, las próximas lecturas y las actividades dejan de usar esta entrevista. El cuestionario, si lo completaste, sigue disponible. Los mensajes que ya enviaste se conservan.</p> : <>
      {workspace && !single && !known && <p className={styles.claim}>{r.idea}</p>}
      {workspace && known && <p>Marcaste que ya lo sabías. Pensá en una vez en que pasó algo distinto.</p>}
      {!workspace && known && <p>{r.question}</p>}
      {r.alternative && !known && !workspace && <div className={styles.alternative}>
        <h3>Otra posibilidad</h3><p>{r.alternative}</p>
      </div>}
      {workspace ? <ReflectionDetails key={r.review} count={sources.length} evidence={evidence}
        alternative={known ? undefined : r.alternative ?? undefined} trial={r.trial} startWithTrial={r.review === 'explore' || known} /> : <>
        <details className={styles.detail}>
          <summary>¿De dónde sale?<CaretDown size={16} aria-hidden="true" /></summary>
          {evidence}
        </details>
        <details className={styles.detail} open={r.review === 'explore' || known || undefined} key={r.review}>
          <summary><Footprints size={17} aria-hidden="true" />Qué podés probar<CaretDown size={16} aria-hidden="true" /></summary>
          {!single && !known && <p>{r.question}</p>}
          <p>{r.trial}</p>
        </details>
      </>}
    </>}
    {workspace && !dismissed && <p className={styles.reviewQuestion}>¿Qué te pareció esta idea?</p>}
    {!dismissed && <div role="group" aria-label="Cómo te resultó la propuesta" aria-describedby={info} className={styles.actions}>
      {options.map(({ value, text, icon: Icon }) => <button key={value} type="button" disabled={busy}
        onClick={() => onReview(r.review === value ? 'unreviewed' : value)}
        aria-pressed={r.review === value}><Icon size={16} aria-hidden="true" />{text}</button>)}
    </div>}
    <div id={info} className={styles.notice} role="status">
      {busy ? 'Actualizando el contexto…' : dismissed ? 'Podés volver a incluir la entrevista cuando quieras.'
        : r.review === 'explore' ? 'El chat puede retomar esta pregunta y ayudarte a probar la idea. Podés cambiar de opinión.'
        : known ? 'El chat va a buscar una excepción o una decisión que todavía puedas cambiar.'
        : workspace ? '«No me representa» aparta esta entrevista del chat y de las próximas propuestas.'
        : 'Si elegís «No me representa», el chat y las próximas propuestas dejarán de usar esta entrevista.'}
      {example && !workspace && ' En este ejemplo, la elección solo dura mientras lo tengas abierto.'}
    </div>
    {dismissed && <button type="button" className={styles.undo} onClick={() => onReview('unreviewed')} disabled={busy}>
      <ArrowUUpLeft size={17} aria-hidden="true" /> Volver a incluir la entrevista
    </button>}
    {error && <p role="alert">{error}</p>}
  </section>;
}
