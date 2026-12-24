'use client';

import { useId, type ReactNode } from 'react';
import { ArrowUUpLeft, Check, Eye, X } from '@phosphor-icons/react';
import { portraitLinkTitle } from '@/lib/profile/portrait-links';
import type { PersonalContext, ReflectionReview } from '@/types';
import styles from './Idea.module.css';

const options = [
  { value: 'explore', text: 'Me sirve', icon: Check },
  { value: 'known', text: 'Ya lo sabía', icon: Eye },
  { value: 'dismissed', text: 'No me representa', icon: X },
] as const;

const origins = {
  model: ['Una hipótesis de la IA', 'La IA propuso esta relación. Umbra comprobó que los fragmentos estén en tus respuestas. La interpretación puede equivocarse.'],
  comparison: ['Dos ocasiones', 'Umbra cruzó la opción que elegiste sobre las dos ocasiones con la diferencia que te interesa. No interviene la IA.'],
  observation: ['Una ocasión', 'Elegiste trabajar con una ocasión. Más adelante podés sumar otra y comparar.'],
};

/** The name of an idea and, in one sentence, who put it together. */
export function ideaOrigin({ reflection: r, sources }: PersonalContext) {
  if (!r) return { label: '', how: '', sources: [] };
  const topic = r.kind === 'comparison' ? portraitLinkTitle(r, sources) : null;
  const [label, how] = topic ? [topic, topic === 'Decidir hoy'
    ? 'Una regla toma la primera prioridad que ordenaste y la frase que elegiste. No interpreta el dibujo ni mide tu personalidad.'
    : 'Una regla cruza estas dos respuestas y arma una pregunta. No interviene la IA ni mide un rasgo.'] : origins[r.kind];
  return { label, how, sources: r.sources.map(id => sources.find(source => source.id === id)).filter(item => !!item) };
}

interface IdeaProps {
  context: PersonalContext;
  onReview: (value: ReflectionReview) => void;
  busy?: boolean;
  error?: string;
  /** The heading, when a section around it takes its name from the idea. */
  id?: string;
  quiet?: boolean;
  children?: ReactNode;
}

/** What Umbra proposes: a question first, the guess behind it and something
 * to try. The person has the last word. */
export function Idea({ context, onReview, busy, error, id, quiet = false, children }: IdeaProps) {
  const info = useId();
  const r = context.reflection;
  if (!r || r.review === 'dismissed') return null;
  const known = r.review === 'known';
  return <>
    {!quiet && <p className={styles.label}>{ideaOrigin(context).label}</p>}
    <h2 id={id} className={styles.question}>{r.question}</h2>
    <p>{known ? 'Marcaste que ya lo sabías. Pensá en una vez en que pasó algo distinto.' : r.idea}</p>
    <div className={styles.more} key={r.review}>
      {r.alternative && !known && <details><summary>Otra posibilidad</summary><p>{r.alternative}</p></details>}
      <details open={r.review === 'explore' || known || undefined}><summary>Qué podés probar</summary><p>{r.trial}</p></details>
    </div>
    <div role="group" aria-label="¿Qué te pareció esta idea?" aria-describedby={info} className={styles.actions}>
      {options.map(({ value, text, icon: Icon }) => <button key={value} type="button" className="chip" disabled={busy}
        onClick={() => onReview(r.review === value ? 'unreviewed' : value)}
        aria-pressed={r.review === value}><Icon size={18} aria-hidden="true" />{text}</button>)}
    </div>
    <p id={info} className={styles.notice} role="status">
      {busy ? 'Actualizando el contexto…'
        : r.review === 'explore' ? 'El chat puede retomar esta pregunta y ayudarte a probar la idea. Podés cambiar de opinión.'
        : known ? 'El chat va a buscar una excepción o una decisión que todavía puedas cambiar.'
        : '«No me representa» aparta esta entrevista del chat y de las próximas propuestas.'}
    </p>
    {error && <p role="alert">{error}</p>}
    {children}
  </>;
}

/** The person said no: the page is blank again, and so is the chat. */
export function IdeaOutside({ onReview, busy, error, id }: Pick<IdeaProps, 'onReview' | 'busy' | 'error' | 'id'>) {
  return <>
    <h2 id={id} className={styles.question}>Dejamos esta idea <b>afuera.</b></h2>
    <p role="status">{busy ? 'Actualizando el contexto…' : 'El chat, las próximas lecturas y las actividades dejan de usar esta entrevista. El cuestionario, si lo completaste, sigue disponible. Los mensajes que ya enviaste se conservan.'}</p>
    <div className="acts"><button type="button" className="act" onClick={() => onReview('unreviewed')} disabled={busy}>
      <ArrowUUpLeft size={19} aria-hidden="true" /> Volver a incluir la entrevista
    </button></div>
    {error && <p role="alert">{error}</p>}
  </>;
}
