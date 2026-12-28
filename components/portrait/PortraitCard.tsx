'use client';

import { useEffect, useId, useRef, useState } from 'react';
import type { Icon } from '@phosphor-icons/react';
import {
  ArrowRight, Binoculars, BookOpen, Check, Coffee, Compass, Ear, HandHeart, HourglassLow,
  ListBullets, Minus, Path, PencilSimple, PersonSimpleWalk, Plus, Shuffle, User, UsersThree,
} from '@phosphor-icons/react';
import { LampDisc } from '@/components/ui/Lamp';
import type { OnboardingQuestion, OnboardingAnswer, PortraitView } from '@/types';
import { CHOICE_CONTEXT_MAX } from '@/lib/onboarding/answer';
import { energyLabels, identity, optionFigures, portraitHint, portraitIndex, portraitView, seedOpening } from '@/lib/onboarding/portrait';
import { wordCount } from '@/lib/utils';
import { RankingPicks } from './RankingPicks';
import { Slide } from './Slide';
import styles from './Portrait.module.css';

type CardProps = {
  question: OnboardingQuestion;
  revision?: OnboardingAnswer | null;
  onSubmit: (answer: OnboardingAnswer) => void;
  onSkip?: () => void;
  /** What the scene should show for the answer on screen. */
  onView?: (view: PortraitView) => void;
  /** Reports the current unsaved draft so navigating back never wipes work. */
  onDraftChange?: (draft: OnboardingAnswer | null) => void;
  submitting?: boolean;
  local?: boolean;
  last?: boolean;
  updating?: boolean;
};

const optionIcons: Record<string, Icon> = {
  make: PencilSimple, learn: BookOpen, people: UsersThree, rest: Coffee, move: PersonSimpleWalk, alone: User, none: HourglassLow,
  listen: Ear, perspective: Binoculars, act: Path, presence: HandHeart, depends: Shuffle,
};

// These optional prompts never become evidence. Only the author's own words
// go into the response, which remains editable before submission.
const guides = [
  ['¿Qué te gustaría tener más presente?', '¿Qué disfrutás de eso?', '¿Qué suele dejarlo para después?'],
  ['¿Qué te ayuda a recuperar energía?', '¿Cómo te das cuenta de que te hizo bien?', '¿Qué cambia según el día?'],
  ['¿Qué impresión das al principio?', '¿Qué aparece cuando entrás en confianza?', '¿Con quién o cuándo se nota más?'],
  ['¿Qué te ayuda cuando hablás de algo importante?', '¿Cómo te lo demuestra la otra persona?', '¿Cuándo buscás algo distinto?'],
  ['¿Cómo fueron tus últimos días?', '¿Qué elegiste hacer para vos?', '¿Qué te hubiera gustado cambiar?'],
  ['¿Qué opciones solés considerar?', '¿Qué pesa más para vos?', '¿Qué te haría cambiar de idea?'],
  ['¿Cómo describirías esta etapa?', '¿Qué está pasando en tu día a día?', '¿Qué te gustaría que se mantenga?'],
  ['¿Qué te viene a la cabeza al leer la pregunta?', '¿En qué se nota en tu día a día?', '¿Cuándo te pasa algo distinto?'],
];
const perspectives = [
  { name: 'Mi historia', questions: [
    '¿Qué aprendiste de alguien que todavía llevás con vos?',
    '¿En qué costumbre tuya se nota?',
    '¿Qué elegiste hacer diferente con los años?',
  ] },
  { name: 'Valores', questions: [
    '¿Qué te importa cuidar incluso cuando nadie lo ve?',
    '¿Qué decisión tomaste por eso?',
    '¿Con qué otra cosa que te importa puede entrar en conflicto?',
  ] },
  { name: 'Emociones', questions: [
    '¿Qué emoción te resulta más difícil mostrar?',
    '¿Cómo la reconocés en vos?',
    '¿Qué hace que te resulte más fácil compartirla?',
  ] },
  { name: 'Intereses', questions: [
    '¿A qué volvés por gusto aunque nadie te lo pida?',
    '¿Qué parte de eso te atrapa?',
    '¿En qué otro ámbito de tu vida aparece algo parecido?',
  ] },
];

export function PortraitCard({ question: q, revision, onSubmit, onSkip, onView, onDraftChange, submitting, local, last, updating }: CardProps) {
  const id = useId();
  const index = portraitIndex(q);
  const prev = revision?.questionId === q.id ? revision : null;
  const [selected, setSelected] = useState<string[]>(prev?.type === 'multi_choice' ? prev.selectedIds
    : prev?.type === 'metaphor' ? [prev.selectedId] : prev?.type === 'ranking' ? prev.orderedIds : []);
  const [position, setPosition] = useState<number | null>(prev?.type === 'polarity' ? prev.value : null);
  const [own, setOwn] = useState(prev?.type === 'open_text' && q.type !== 'open_text');
  const field = useRef<HTMLTextAreaElement>(null);
  const [parts, setParts] = useState([prev?.type === 'open_text' ? prev.text : '', '', '']);
  const [step, setStep] = useState<number | null>(null);
  const [angle, setAngle] = useState<number | null>(null);
  const prompts = q.id === seedOpening.id
    ? ['¿Qué falta o quedó mal contado?', '¿Cómo lo dirías vos?', '¿En qué parte de tu día se nota?']
    : angle === null ? guides[index] : perspectives[angle].questions;
  const line = step ?? 0;
  const writing = parts.map(part => part.trim()).filter(Boolean).join('\n\n');
  const remaining = 4800 - parts.reduce((total, part, i) => total + (line !== i && part.trim() ? part.trim().length + 2 : 0), 0);
  function guideStep(next: number | null) {
    if (next === null) setParts([writing, '', '']);
    setStep(next);
    requestAnimationFrame(() => field.current?.focus({ preventScroll: true }));
  }
  const [note, setNote] = useState(prev && 'context' in prev ? prev.context ?? '' : '');
  const [showNote, setShowNote] = useState(!!note);
  const [alert, setAlert] = useState('');
  const wantWriting = own || q.type === 'open_text';
  const wc = wordCount(writing);
  const optional = local && q.type === 'open_text';
  const minWords = !optional && q.type === 'open_text' ? q.minWords : 1;
  const maxWords = q.type === 'open_text' ? q.maxWords : 200;
  const complete = wantWriting ? wc >= minWords && wc <= maxWords && writing.length <= 4800 && step === null :
    q.type === 'polarity' ? position !== null :
    q.type === 'ranking' ? selected.length === q.items.length : selected.length > 0;

  function compose(answeredAt: string): OnboardingAnswer | null {
    const base = { questionId: q.id, answeredAt };
    const extra = showNote && note.trim().length ? { context: note.trim() } : {};
    if (wantWriting) return { ...base, type: 'open_text', text: writing };
    if (q.type === 'polarity') return position === null ? null : { ...base, ...extra, type: q.type, value: position };
    if (!selected.length) return null;
    if (q.type === 'multi_choice') return { ...base, ...extra, type: q.type, selectedIds: selected };
    if (q.type === 'ranking') return { ...base, ...extra, type: q.type, orderedIds: selected };
    if (q.type === 'metaphor') return { ...base, ...extra, type: q.type, selectedId: selected[0] };
    return null;
  }
  const currentDraft = compose('');
  const { question, figure, said } = portraitView(q, currentDraft);
  useEffect(() => onView?.({ question, figure, said }), [onView, question, figure, said]);
  const draftKey = currentDraft ? JSON.stringify(currentDraft) : '';
  const draftCallback = useRef(onDraftChange);
  draftCallback.current = onDraftChange;
  useEffect(() => {
    if (!draftCallback.current) return;
    draftCallback.current(draftKey ? (JSON.parse(draftKey) as OnboardingAnswer) : null);
  }, [draftKey]);

  function choose(choice: string, multiple: boolean) {
    const next = selected.includes(choice) ? [] : [choice];
    const ids = multiple && choice !== 'none'
      ? selected.includes(choice) ? selected.filter(value => value !== choice)
        : [...selected.filter(value => value !== 'none'), choice]
      : next;
    if (multiple && ids.length > 2) {
      setAlert('Ya elegiste dos. Tocá una de ellas para cambiarla.');
      return;
    }
    setAlert('');
    setSelected(ids);
  }
  function submit() {
    const answer = compose(new Date().toISOString());
    if (!submitting && complete && answer) onSubmit(answer);
  }

  return <div className={styles.card}>
    <h2 id={id} className="voice">{q.prompt}</h2>
    <p id={id + '-help'} className={styles.guide}>{step !== null ? 'Las tres partes forman una respuesta. Al final podés revisarla.' : own ? 'Tu texto reemplaza las opciones para esta pregunta.' : portraitHint(q)}</p>
    <fieldset aria-labelledby={id} aria-describedby={id + '-help'} disabled={submitting} className={styles.field}>
      {wantWriting ? <>
        {q.id === identity.id && (step === null || step === 0) && <div className={styles.angles} role="group" aria-label="Ideas para escribir">
          {perspectives.map(({ name }, i) => <button key={name} type="button" className="chip" aria-pressed={angle === i}
            onClick={() => {
              const selectedAngle = angle === i ? null : i;
              setAngle(selectedAngle);
              guideStep(selectedAngle === null ? null : 0);
            }}>{name}</button>)}
        </div>}
        <div className="field">
          {step !== null && <div className={styles.prompt} aria-live="polite">
            <span>{line + 1} de 3</span><h3 id={id + '-prompt'}>{prompts[line]}</h3>
          </div>}
          <textarea ref={field} rows={step !== null ? 3 : 5} aria-labelledby={step === null ? id : id + '-prompt'}
            aria-describedby={id + '-count'} aria-invalid={wc > maxWords}
            value={parts[line]} maxLength={Math.max(0,remaining)} autoComplete="off" placeholder={step === null ? 'Escribí acá, a tu manera…' : 'Podés dejar este paso en blanco…'}
            onChange={event => setParts(parts.map((part, i) => i === line ? event.target.value : part))} />
        </div>
        <div className={styles.helper}>
          <button type="button" className="text-act" onClick={() => guideStep(step === null ? 0 : null)} aria-expanded={step !== null}>
            {step === null ? <><Compass size={19} aria-hidden="true" />Guiame paso a paso</> : <><PencilSimple size={19} aria-hidden="true" />Ver todo el texto</>}
          </button>
          <span id={id + '-count'} role="status" data-over={wc > maxWords}>{optional && !wc ? 'Opcional'
            : wc < minWords ? `Mínimo ${minWords} ${minWords === 1 ? 'palabra' : 'palabras'} · ${wc}` : `${wc} de ${maxWords} palabras`}</span>
        </div>
        {remaining <= parts[line].length && <p role="status" className={styles.hint}>Llegaste al límite de caracteres.</p>}
        {step !== null && <p className={styles.hint}>Podés omitir nombres y lugares.</p>}
        {local && step === null && <p className={styles.hint}>Este texto queda para vos. La prueba solo combina las opciones que marcaste.</p>}
      </> : <>
        {q.type === 'multi_choice' && <>
          <div className={`picks ${q.allowMultiple ? styles.pairs : ''}`}>
            {q.options.map(option => {
              const Sign = optionIcons[option.id];
              return <button type="button" key={option.id} className="pick" data-wide={option.id === 'none' || undefined}
                aria-pressed={selected.includes(option.id)} onClick={() => choose(option.id, q.allowMultiple === true)}>
                {Sign && <Sign size={24} aria-hidden="true" />}{option.label}
              </button>;
            })}
          </div>
          {q.allowMultiple && <p role="status" className={alert ? styles.hint : 'sr-only'}>{alert || `${selected.length} de 2 opciones elegidas`}</p>}
        </>}
        {q.type === 'polarity' && <>
          <Slide names={energyLabels} value={position} onChange={setPosition} blank="Elegí un punto" labelledBy={id}
            marks={[energyLabels[0], 'Ambas', energyLabels[4]]} ends={[<User key="alone" size={24} aria-hidden="true" />, <UsersThree key="others" size={28} aria-hidden="true" />]} />
          <p className={styles.hint}>Si cambia según el día, podés explicarlo con tus palabras.</p>
        </>}
        {q.type === 'ranking' && <RankingPicks items={q.items} value={selected} onChange={setSelected} />}
        {q.type === 'metaphor' && <div className={`picks ${styles.pairs} ${styles.pictures}`}>
          {q.cards.map(item => <button type="button" className="pick" aria-pressed={selected.includes(item.id)} key={item.id} onClick={() => choose(item.id, false)}>
            <LampDisc figure={optionFigures[item.id]} /><span><strong>{item.title}</strong>{item.description}</span>
          </button>)}
        </div>}
      </>}

      {q.type !== 'open_text' && step === null && <div className={styles.notes}>
        <button type="button" className="text-act" onClick={() => { setOwn(!own); setAlert(''); }} aria-pressed={own}>
          {own ? <ListBullets size={19} aria-hidden="true" /> : <PencilSimple size={19} aria-hidden="true" />}{own ? 'Volver a las opciones' : 'Responder a mi manera'}
        </button>
        {!own && complete && <button type="button" className="text-act" onClick={() => setShowNote(!showNote)} aria-expanded={showNote}>
          {showNote ? <Minus size={18} aria-hidden="true" /> : <Plus size={18} aria-hidden="true" />}{showNote ? 'Quitar aclaración' : 'Aclarar'}
        </button>}
        {showNote && !own && complete && <div className="field">
          <label htmlFor={id + '-note'}>¿En qué casos sería distinto?</label>
          <textarea id={id + '-note'} rows={2} maxLength={CHOICE_CONTEXT_MAX} placeholder="Agregá un matiz…" autoComplete="off"
            value={note} onChange={event => setNote(event.target.value)} />
          {local && <p>Esta prueba deja afuera los cruces que tengan una aclaración tuya.</p>}
        </div>}
      </div>}
    </fieldset>
    {step !== null ? <div className={styles.actions}>
      <button type="button" disabled={submitting} className="quiet-act" onClick={() => guideStep(line === 0 ? null : line - 1)}>{line === 0 ? 'Volver' : 'Anterior'}</button>
      <button type="button" disabled={submitting} className="act" onClick={() => guideStep(line === 2 ? null : line + 1)}>
        {line === 2 ? 'Revisar mi respuesta' : 'Siguiente paso'}<ArrowRight size={20} aria-hidden="true" />
      </button>
    </div> : <div className={styles.actions}>
      {onSkip && q.type === 'open_text' && !writing && <button type="button" className="text-act" onClick={onSkip}>{updating ? 'Dejar en blanco' : last ? 'Terminar sin escribir' : 'Seguir sin escribir'}</button>}
      <button className="act" type="button" disabled={!complete || submitting} aria-busy={submitting || undefined} onClick={submit}>
        {submitting ? <><span className="spinner" aria-hidden="true" />Guardando</> : <>{updating ? 'Guardar cambio' : last ? 'Ver mi recorrido' : 'Continuar'}
          {complete && updating ? <Check size={20} aria-hidden="true" /> : <ArrowRight size={20} aria-hidden="true" />}</>}
      </button>
    </div>}
  </div>;
}
