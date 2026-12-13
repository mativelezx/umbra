'use client';

import { useId, useRef, useState } from 'react';
import { ArrowRight, Compass, Check, Plus, Minus, PencilSimpleLine, ListBullets, ArrowCounterClockwise, CaretUp, CaretDown } from '@phosphor-icons/react';
import type { OnboardingQuestion, OnboardingAnswer } from '@/types';
import { CHOICE_CONTEXT_MAX } from '@/lib/onboarding/answer';
import { energyLabels, identity, imagePlates, portraitHint, portraitIndex, seedOpening, timeSpent } from '@/lib/onboarding/portrait';
import { wordCount } from '@/lib/utils';
import { Plate, Stamp } from './Plate';
import styles from './Portrait.module.css';

type CardProps = {
  question: OnboardingQuestion;
  revision?: OnboardingAnswer | null;
  onSubmit: (answer: OnboardingAnswer) => void;
  onSkip?: () => void;
  onInteract?: (choice: number, plate?: number) => void;
  submitting?: boolean;
  local?: boolean;
  last?: boolean;
  updating?: boolean;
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
function Pulse({ position }: { position: number | null }) {
  const x = 22 + (position ?? 50) * 3.16;
  return <svg className={styles.sea} aria-hidden="true" viewBox="0 0 360 78" fill="none" preserveAspectRatio="none">
    {Array.from({ length: 8 }, (_, i) => <path key={i}
      d={`M1 ${48+i*3} C68 ${32+i*3} 136 ${60+i*2} 196 ${48+i*3} S302 ${27+i*4} 359 ${51+i*2}`}
      stroke="currentColor" strokeWidth=".8" opacity={.85 - i * .085} />)}
    <g style={{ transform: `translate(${x}px,22px)` }}>
      <path d="M0 -16Q1 -2 12 0Q1 2 0 16Q-1 2 -12 0Q-1 -2 0 -16Z" stroke="currentColor" fill={position === null ? 'none' : 'currentColor'} />
      <path d="M15 -13v8m-4 -4h8" stroke="currentColor" />
    </g>
  </svg>;
}

export function PortraitCard({ question: q, revision, onSubmit, onSkip, onInteract, submitting, local, last, updating }: CardProps) {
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
  const guide = portraitHint(q);
  function choose(choice: string, multiple: boolean, plate?: number) {
    const next = selected.includes(choice) ? [] : [choice];
    const ids = multiple && choice !== 'none'
      ? selected.includes(choice) ? selected.filter(id => id !== choice)
        : [...selected.filter(value => value !== 'none'), choice]
      : next;
    if (multiple && ids.length > 2) {
      setAlert('Ya elegiste dos. Tocá una de ellas para cambiarla.');
      return;
    }
    setAlert('');
    setSelected(ids);
    onInteract?.(ids.length, ids.length ? plate : undefined);
  }
  function shift(order: number, distance: number) {
    const next = [...selected];
    [next[order], next[order + distance]] = [next[order + distance], next[order]];
    setSelected(next);
    onInteract?.(order + distance + 1);
  }
  function intensity(value: number) {
    setPosition(value);
    onInteract?.(value / 25);
  }
  function submit() {
    if (submitting || !complete) return;
    const base = { questionId: q.id, answeredAt: new Date().toISOString() };
    const extra = showNote && note.trim().length ? { context: note.trim() } : {};
    if (wantWriting) onSubmit({ ...base, type: 'open_text', text: writing.trim() });
    else if (q.type === 'multi_choice') onSubmit({ ...base, ...extra, type: q.type, selectedIds: selected });
    else if (q.type === 'ranking') onSubmit({ ...base, ...extra, type: q.type, orderedIds: selected });
    else if (q.type === 'metaphor') onSubmit({ ...base, ...extra, type: q.type, selectedId: selected[0] });
    else if (q.type === 'polarity' && position !== null) onSubmit({ ...base, ...extra, type: q.type, value: position });
  }

  return <div className={`${styles.card} portrait-question`}>
    <h2 id={id}>{q.prompt}</h2>
    <p id={id + '-help'} className={styles.guide}>{step !== null ? 'Las tres partes forman una respuesta. Al final podés revisarla.' : own ? 'Tu texto reemplaza las opciones para esta pregunta.' : guide}</p>
    <fieldset aria-labelledby={id} aria-describedby={id + '-help'} disabled={submitting} className={styles.field}>
      {wantWriting ? <>
        {q.id === identity.id && (step === null || step === 0) && <div className={styles.angles} role="group" aria-label="Ideas para escribir">
          {perspectives.map(({ name }, i) => <button key={name} type="button" aria-pressed={angle === i}
            onClick={() => {
              const selectedAngle = angle === i ? null : i;
              setAngle(selectedAngle);
              onInteract?.(selectedAngle === null ? 0 : selectedAngle + 1);
              guideStep(selectedAngle === null ? null : 0);
            }}>{name}</button>)}
        </div>}
        <div className={styles.helper}>
          <button type="button" onClick={() => guideStep(step === null ? 0 : null)} aria-expanded={step !== null}>
            {step === null ? <><Compass />Guiame paso a paso</> : <><PencilSimpleLine />Ver todo el texto</>}
          </button>
          <span id={id + '-count'} role="status" data-over={wc > maxWords}>{optional && !wc ? 'Opcional'
            : wc < minWords ? `Mínimo ${minWords} ${minWords === 1 ? 'palabra' : 'palabras'} · ${wc}` : `${wc} de ${maxWords} palabras`}</span>
        </div>
        {step !== null && <div className={styles.prompt} aria-live="polite">
          <span>{line + 1} / 3</span><h3 id={id + '-prompt'}>{prompts[line]}</h3>
        </div>}
        <textarea ref={field} className={styles.writing} rows={step !== null ? 3 : 4} aria-labelledby={step === null ? id : id + '-prompt'}
          aria-describedby={id + '-count'} aria-invalid={wc > maxWords}
          value={parts[line]} maxLength={Math.max(0,remaining)} autoComplete="off" placeholder={step === null ? 'Escribí acá, a tu manera…' : 'Podés dejar este paso en blanco…'}
          onChange={event => setParts(parts.map((part, i) => i === line ? event.target.value : part))} />
        {remaining <= parts[line].length && <p role="status" className={styles.hint}>Llegaste al límite de caracteres.</p>}
        {step !== null && <p className={styles.hint}>Podés omitir nombres y lugares.</p>}
        {local && step === null && <p className={styles.hint}>Este texto queda para vos. La prueba solo combina las opciones que marcaste.</p>}
      </> : <>
        {q.type === 'multi_choice' && q.allowMultiple && <>
          <div className={styles.tiles}>
            {q.options.filter(option => option.id !== 'none').map(option => <button type="button" key={option.id}
              aria-pressed={selected.includes(option.id)} onClick={() => choose(option.id, true)}>
              <Stamp id={option.id} />
              <span>{option.label}</span>
              {selected.includes(option.id) && <i><Check weight="bold" size={13} /></i>}
            </button>)}
          </div>
          {q.id === timeSpent.id && <button className={styles.noTime} type="button" aria-pressed={selected.includes('none')}
            onClick={() => choose('none', true)}><span>{selected.includes('none') && <Check size={14} />}</span>No tuve tiempo libre</button>}
          <p role="status" className={alert ? styles.hint : styles.sr}>{alert || `${selected.length} de 2 opciones elegidas`}</p>
        </>}
        {q.type === 'polarity' && <div className={styles.scale}>
          <output aria-live="polite">{position === null ? 'Elegí un punto' : energyLabels[position / 25]}</output>
          <Pulse position={position} />
          <div className={styles.slide}>
            <div aria-hidden="true">{energyLabels.map((_, i) => <i key={i} />)}</div>
            <input aria-labelledby={id} type="range" min={0} max={100} step={25} aria-valuetext={position === null ? 'Sin elegir' : energyLabels[position / 25]}
              value={position ?? 50} data-blank={position === null}
              onChange={event => intensity(event.currentTarget.valueAsNumber)} onClick={event => intensity(event.currentTarget.valueAsNumber)}
              onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); intensity(event.currentTarget.valueAsNumber); } }} />
          </div>
          <div className={styles.labels}>{[0, 50, 100].map(v =>
            <button type="button" key={v} onClick={() => intensity(v)} aria-pressed={position === v}>{v === 50 ? 'Ambas' : energyLabels[v / 25]}</button>)}</div>
          <p className={styles.hint}>Si cambia según el día, podés explicarlo con tus palabras.</p>
        </div>}
        {q.type === 'multi_choice' && !q.allowMultiple && <div className={styles.lines}>
          {q.options.map((option, i) => <button key={option.id} type="button" aria-pressed={selected.includes(option.id)}
            onClick={() => choose(option.id, false)}><span>{String.fromCharCode(65 + i)}</span>{option.label}
            {selected.includes(option.id) && <Check size={18} weight="bold" />}</button>)}
        </div>}
        {q.type === 'ranking' && <div className={styles.order}>
          <ol>
            {[...selected.map(value => q.items.find(item => item.id === value)!), ...q.items.filter(item => !selected.includes(item.id))].map((item, i) =>
              <li key={item.id} data-chosen={selected.includes(item.id)}>
                <button type="button" aria-pressed={selected.includes(item.id)}
                  onClick={() => {
                    const ids = selected.includes(item.id) ? selected.filter(s => s !== item.id) : [...selected, item.id];
                    setSelected(ids); onInteract?.(ids.length);
                  }}><span>{selected.includes(item.id) ? i + 1 : <Plus size={15} />}</span>{item.label}</button>
                {selected.includes(item.id) && <div>
                  <button type="button" aria-label={`Subir ${item.label}`} disabled={i === 0} onClick={() => shift(i, -1)}><CaretUp size={15} /></button>
                  <button type="button" aria-label={`Bajar ${item.label}`} disabled={i === selected.length - 1} onClick={() => shift(i, 1)}><CaretDown size={15} /></button>
                </div>}
              </li>)}
          </ol>
          <div className={styles.helper}><span role="status">{selected.length === q.items.length ? 'Orden completo' : `${selected.length} de ${q.items.length} en orden`}</span>
            <button type="button" onClick={() => { setSelected([]); onInteract?.(0); }} disabled={!selected.length}><ArrowCounterClockwise /> Reordenar</button>
          </div>
        </div>}
        {q.type === 'metaphor' && <div className={styles.pictures}>
          {q.cards.map((item, i) => <button type="button" aria-pressed={selected.includes(item.id)}
            key={item.id} onClick={() => choose(item.id, false, imagePlates[i])}>
            <Plate number={imagePlates[i]} /><span><strong>{item.title}</strong>{item.description}</span>
          </button>)}
        </div>}
      </>}

      {q.type !== 'open_text' && step === null && <div className={styles.notes}>
        <div className={styles.noteButtons}>
          <button type="button" onClick={() => {
            setOwn(!own); setAlert(''); onInteract?.(0);
          }} aria-pressed={own}>
            {own ? <ListBullets /> : <PencilSimpleLine />}{own ? 'Volver a las opciones' : 'Responder a mi manera'}
          </button>
          {!own && complete && <button type="button" onClick={() => setShowNote(!showNote)} aria-expanded={showNote}>
            {showNote ? <Minus /> : <Plus />}{showNote ? 'Quitar aclaración' : 'Aclarar'}
          </button>}
        </div>
        {showNote && !own && complete && <label className={styles.note}>¿En qué casos sería distinto?
          <textarea rows={2} maxLength={CHOICE_CONTEXT_MAX} placeholder="Agregá un matiz…" autoComplete="off"
            value={note} onChange={event => setNote(event.target.value)} />
          {local && <span>Esta prueba deja afuera los cruces que tengan una aclaración tuya.</span>}</label>}
      </div>}
    </fieldset>
    {step !== null ? <div className={styles.actions}>
      <button type="button" disabled={submitting} className={styles.quiet} onClick={() => guideStep(line === 0 ? null : line - 1)}>{line === 0 ? 'Volver' : 'Anterior'}</button>
      <button type="button" disabled={submitting} className={styles.primary} onClick={() => guideStep(line === 2 ? null : line + 1)}>
        {line === 2 ? 'Revisar mi respuesta' : 'Siguiente paso'}<ArrowRight size={19} />
      </button>
    </div> : <div className={styles.actions}>
      {onSkip && q.type === 'open_text' && !writing && <button type="button" className={styles.quiet} onClick={onSkip}>{updating ? 'Dejar en blanco' : last ? 'Terminar sin escribir' : 'Seguir sin escribir'}</button>}
      <button className={styles.primary} type="button" aria-label={submitting ? 'Guardando' : updating ? 'Guardar cambio' : last ? 'Ver mi recorrido' : 'Continuar'} disabled={!complete || submitting} onClick={submit}>
        {submitting ? 'Guardando…' : updating ? 'Guardar cambio' : last ? 'Ver mi recorrido' : 'Continuar'}<ArrowRight size={19} />
      </button>
    </div>}
  </div>;
}
