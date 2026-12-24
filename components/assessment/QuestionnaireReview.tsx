import type { RefObject } from 'react';
import { ArrowLeft, ArrowRight } from '@phosphor-icons/react';
import { Room } from '@/components/layout/Room';
import { Button } from '@/components/ui/Button';
import { Moon } from '@/components/ui/Moon';
import { Notice } from '@/components/ui/Notice';
import { BFI2S_CHOICES, BFI2S_ITEMS } from '@/lib/assessment/bfi2s';
import { blocks } from './QuestionnaireItems';
import styles from './SelfReport.module.css';

const phase = (answer: number | null) => ((answer ?? 1) - 1) / 4;

/** Everything they marked, at once. Each moon is one raw answer: there is no
 * score on this screen. */
export function QuestionnaireReview({ heading, answers, localOnly, demo, existing, saving, error, onAnswer, onBack, onSave, onLeave }: {
  heading: RefObject<HTMLHeadingElement>; answers: readonly (number | null)[]; localOnly: boolean; demo: boolean; existing: boolean;
  saving: boolean; error: string | null; onAnswer: (position: number, value: number) => void;
  onBack: () => void; onSave: () => void; onLeave: () => void;
}) {
  return <Room figure="answering" title={<>Ya está: <b>30 respuestas.</b></>}
    extra={<div className={styles.sky}>
      <div aria-hidden="true">{answers.map((answer, i) => <Moon key={i} part={phase(answer)} size={22} />)}</div>
      <p>Cada luna es una respuesta. Más llena, más de acuerdo.</p>
    </div>}
    bar={<>
      <button type="button" aria-label="Volver a las frases" disabled={saving} onClick={onBack}><ArrowLeft size={20} aria-hidden="true" /></button>
      <span>Revisión</span><p><b>30</b> de 30</p>
    </>}
    foot={<>
      <span>{localOnly ? 'La cuenta se hace en tu navegador.' : demo ? 'Este ejemplo no guarda respuestas.' : existing ? 'Al guardar, reemplazás el cuestionario anterior.' : 'Se guardan en tu cuenta las respuestas y los promedios.'}</span>
      <button type="button" disabled={saving} onClick={onLeave}>{localOnly ? 'Borrar y salir' : 'Salir sin guardar'}</button>
    </>}>
    <div data-assessment="review">
      <h1 ref={heading} tabIndex={-1}>Revisá <b>tus respuestas</b></h1>
      <p>Todavía podés cambiar cualquiera. Si una varía según el contexto, elegí la que mejor te describa en general.</p>
      <div className={styles.review}>{blocks.map(block => <details key={block} name="review-group">
        <summary>Bloque {block + 1}
          <span aria-hidden="true">{answers.slice(block * 6, block * 6 + 6).map((answer, i) => <Moon key={i} part={phase(answer)} size={18} />)}</span>
        </summary>
        {BFI2S_ITEMS.slice(block * 6, block * 6 + 6).map((item, i) => {
          const position = block * 6 + i;
          return <label key={position}>
            <span>{position + 1}. {item}</span>
            <select aria-label={`${position + 1}. ${item}`} value={answers[position] ?? ''} disabled={saving} onChange={event => onAnswer(position, Number(event.target.value))}>
              {BFI2S_CHOICES.map((choice, k) => <option value={k + 1} key={choice}>{k + 1} · {choice}</option>)}
            </select>
          </label>;
        })}
      </details>)}</div>
      {error && <Notice error>{error}</Notice>}
      <div className="acts"><Button loading={saving} onClick={onSave}>
        {localOnly ? 'Ver mis cinco tarjetas' : demo ? 'Ver mi resultado local' : 'Guardar y ver mi resultado'} <ArrowRight size={20} aria-hidden="true" />
      </Button></div>
    </div>
  </Room>;
}
