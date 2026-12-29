import type { RefObject } from 'react';
import { ArrowRight, ArrowsClockwise, ChatCircle, DownloadSimple, Flask, LockSimple, UserCircle, type Icon } from '@phosphor-icons/react';
import { Room } from '@/components/layout/Room';
import { Moon } from '@/components/ui/Moon';
import { StepDetails } from '@/components/ui/StepDetails';
import { Tick } from '@/components/ui/Tick';
import { BFI2S_ATTRIBUTION, BFI2S_CHOICES, BFI2S_SOURCE } from '@/lib/assessment/bfi2s';
import styles from './SelfReport.module.css';

type Fact = { Sign: Icon; name: string; text: string };

const onDevice: Fact[] = [
  { Sign: LockSimple, name: 'Sin cuenta y sin IA', text: 'Las respuestas quedan en la memoria de esta pestaña. Al salir o recargar se pierden.' },
  { Sign: UserCircle, name: 'Tu perfil no cambia', text: 'Si ya tenés uno en Umbra, esta prueba lo deja tal como está.' },
];
const inAccount: Fact[] = [
  { Sign: UserCircle, name: 'En tu cuenta', text: 'Se guardan tus 30 respuestas y los cinco promedios.' },
  { Sign: ChatCircle, name: 'Para la IA', text: 'Puede usar los promedios, junto con lo que contaste, en próximas lecturas, actividades y conversaciones. No recibe tus respuestas una por una.' },
  { Sign: Flask, name: 'Para nada más', text: 'No entrenan el modelo de aprendizaje automático ni suman datos de investigación.' },
  { Sign: DownloadSimple, name: 'Siguen siendo tuyas', text: 'Podés descargarlas, reemplazarlas al repetir el cuestionario o eliminarlas al borrar tu cuenta. Si salís antes de guardar, se pierde el borrador.' },
];
const again: Fact = { Sign: ArrowsClockwise, name: 'Reemplazan a las anteriores', text: 'Las lecturas y actividades que ya tenés quedan fuera de la versión actual. Las próximas usan estas respuestas.' };

export function QuestionnaireIntro({ heading, localOnly, demo, existing, started, accepted, onAccept, onStart, onLeave, prefilled }: {
  heading: RefObject<HTMLHeadingElement>; localOnly: boolean; demo: boolean; existing: boolean; started: boolean;
  prefilled?: boolean; accepted: boolean; onAccept: (value: boolean) => void; onStart: () => void; onLeave: () => void;
}) {
  const facts = localOnly ? onDevice : existing ? [...inAccount, again] : inAccount;
  return <Room wide figure="answering" history={false} title={<>Los números salen <b>de tus respuestas.</b></>}
    text="Cinco promedios y una cuenta que podés revisar."
    note={localOnly ? 'Cuestionario Big Five · BFI-2-S en español. Uso académico. No es una evaluación clínica.'
      : 'No es una evaluación clínica. Completarlo no valida la estimación experimental del modelo.'}>
    <div data-assessment="intro">
      <h1 ref={heading} tabIndex={-1}>{localOnly ? <>¿Cómo <b>te describís?</b></> : <>Cuestionario de <b>30 frases</b></>}</h1>
      {prefilled && <p><b>Caso de Mati.</b> Las 30 respuestas vienen marcadas. Podés cambiarlas antes de guardar.</p>}
      <p>Marcás cuánto se parece cada frase a cómo solés ser, aunque hoy haya sido un día distinto. No hay respuestas correctas{localOnly ? '.' : ' y es opcional.'}</p>
      <div className={styles.label}><h2>Qué se guarda y quién lo usa</h2>{!localOnly && <StepDetails step="questionnaire" />}</div>
      <dl className={styles.facts}>{facts.map(({ Sign, name, text }) => <div key={name}>
        <dt><Sign size={21} aria-hidden="true" />{name}</dt><dd>{text}</dd>
      </div>)}</dl>
      <Tick checked={accepted} onChange={event => onAccept(event.target.checked)}>
        {localOnly ? 'Tengo 18 años o más y quiero responder en este dispositivo.' : 'Quiero responder y autorizo este uso de mis respuestas.'}
      </Tick>
      {demo && !localOnly && <p role="status" className={styles.demo}>Modo de ejemplo. Podés responder y ver el cálculo. No se guarda ni se envía nada.</p>}
      <div className="acts">
        <button type="button" className="act" disabled={!accepted} onClick={onStart}>Empezar las 30 preguntas <ArrowRight size={20} aria-hidden="true" /></button>
        <button type="button" className="quiet-act" onClick={onLeave}>{localOnly && started ? 'Borrar y salir' : 'Ahora no'}</button>
      </div>
      <div className={styles.folds}>
        <details><summary>Cómo usar los cinco niveles de acuerdo</summary>
          <p>Cada frase completa «Me describo como alguien…». El número dice cuánto estás de acuerdo con ella. No mide frecuencia ni mérito.</p>
          <ol className={styles.levels}>{BFI2S_CHOICES.map((choice, i) => <li key={choice}><Moon part={i / 4} size={22} />{i + 1} · {choice}</li>)}</ol>
          <p>El 2 y el 4 expresan una inclinación leve. Reservá el 1 y el 5 para un desacuerdo o acuerdo fuerte. El 3 es una respuesta neutral. {!prefilled && 'Ninguna opción viene marcada.'}</p>
          <p>Si una frase está en negativo, respondela tal como está escrita. Umbra aplica la clave al final. Podés revisar cada respuesta antes de {localOnly ? 'ver el resultado' : 'guardar'}.</p>
        </details>
        <details><summary>Instrumento original y permiso de uso</summary>
          <p>{BFI2S_ATTRIBUTION}</p>
          <p><a href={BFI2S_SOURCE} target="_blank" rel="noreferrer">Ver el formulario publicado por los autores</a></p>
        </details>
      </div>
    </div>
  </Room>;
}
