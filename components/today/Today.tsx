'use client';

import { useEffect, useId, useRef, useState, type ReactNode, type Ref } from 'react';
import { ArrowRight, ArrowUpRight, CaretDown, Check, Rows, User, X } from '@phosphor-icons/react';
import { WorkspaceLink as Link } from '@/components/layout/WorkspaceLink';
import { useViewPreference } from '@/components/layout/WorkspaceViews';
import { activityIllustration } from '@/components/plan/activity-illustration';
import { ActivitySteps } from '@/components/plan/ActivitySteps';
import { ExplainedText } from '@/components/ui/ExplainedText';
import { LampDisc } from '@/components/ui/Lamp';
import { Stage } from '@/components/ui/Stage';
import { SourceList } from '@/components/context/SourceList';
import { SourceTags } from '@/components/context/SourceTags';
import type { DailyTalk, DevelopmentArea, PersonalContext } from '@/types';
import { triedDraft } from './DailyChat';
import styles from './Today.module.css';

function DayTitle({ firstName }: { firstName?: string | null }) {
  // Use the visitor's own calendar. This is not a measurement or an
  // assertion that a saved action happened on today's date.
  const [date, setDate] = useState<Date | null>(null);
  useEffect(() => {
    const update = () => setDate(new Date());
    update();
    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const hour = date?.getHours();
  const hello = hour === undefined ? 'Hola' : hour < 6 || hour >= 20 ? 'Buenas noches' : hour < 13 ? 'Buen día' : 'Buenas tardes';
  const day = date?.toLocaleDateString('es-AR', { weekday: 'long', month: 'long', day: 'numeric' });
  return <header className={styles.heading}>
    <h1>{hello}{firstName ? <>, <b>{firstName}</b></> : ''}.</h1>
    <span>{day ? day[0].toLocaleUpperCase('es') + day.slice(1) : 'Hoy'}</span>
  </header>;
}

interface TodayProps {
  firstName?: string | null;
  areas: DevelopmentArea[];
  context?: PersonalContext;
  loading?: boolean;
  saving?: boolean;
  error?: string | null;
  retry?: () => void;
  example?: boolean;
  starter?: boolean;
  withdrawn?: boolean;
  /** The same setting the chat uses. Without it there is nothing to propose. */
  history: boolean;
  onHistory: (value: boolean) => void;
  onToggle: (areaId: string, actionId: string, goalId: string) => void;
  chat: (talk: Ref<DailyTalk>, activity?: string, finished?: boolean) => ReactNode;
}

/** The day starts with one proposal taken from the person's own answers, not
 * with an empty box. Nothing is sent, scheduled or marked until they choose. */
export function Today({ firstName, areas, context, history, onHistory, onToggle, chat, loading, saving, error, retry, example, withdrawn, starter }: TodayProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const talk = useRef<DailyTalk>(null);
  const title = useId();
  const [selected, choose] = useViewPreference('currentActivity', null);
  const [showWhy, setShowWhy] = useState(false);
  const items = areas.flatMap(area => area.actions.map(action => ({ area, action, key: JSON.stringify([area.id,action.id]) })));
  const current = items.find(item => item.key === selected) ??
    items.find(item => item.action.microGoals.some(goal => goal.completed) && item.action.microGoals.some(goal => !goal.completed)) ??
    items.find(item => item.action.microGoals.some(goal => !goal.completed)) ?? items[0];
  const index = items.indexOf(current);
  const alternatives = [...items.slice(index + 1), ...items.slice(0,Math.max(0,index))].filter(item =>
    !item.action.microGoals.length || item.action.microGoals.some(step => !step.completed)).slice(0,2);
  const { area, action } = current ?? {};
  const cited = context?.sources.filter(source => area?.sources?.includes(source.id)) ?? [];
  const steps = action?.microGoals ?? [];
  const done = steps.filter(step => step.completed).length;
  const finished = !saving && steps.length > 0 && done === steps.length;
  function pick(key: string) {
    choose(key);
    setShowWhy(false);
    dialog.current?.close();
  }

  const offer = !history ? { lead: '¿Qué tenés', title: 'en mente?', text: 'Hoja en blanco. Umbra solo ve lo que escribas ahora.' }
    : action ? { lead: finished ? '¿Cómo te fue?' : starter ? 'Algo corto para hoy' : '¿Arrancamos?', title: action.title, text: action.description }
    : loading ? { lead: 'Buscando', title: 'tus actividades…' }
    : retry ? { lead: 'No pudimos leer', title: 'tus actividades.', text: 'Siguen guardadas. Podés volver a cargarlas o escribir igual.' }
    : withdrawn ? { lead: 'Sin tu entrevista,', title: 'vos elegís cómo seguir.', text: 'La apartaste, junto con sus propuestas. Podés volver a incluirla desde tu perfil.' }
    : { lead: 'Todavía no hay', title: 'actividades.', text: 'Pedilas a partir de tu lectura o empezá por escribir acá abajo.' };
  const proposal = history && action ? action : null;
  const figure = !history ? 'history' : action ? activityIllustration(action.title) : 'wondering';

  return <div className={styles.today} data-daily="">
    <DayTitle firstName={firstName} />
    <div className={styles.desk}>
      <section aria-label="Actividad de hoy" className={styles.activity}>
        <Stage figure={figure} history={history} tall={showWhy} priority after={proposal && area &&
          <div id={title + '-why'} hidden={!showWhy} className={styles.why}>
            <p><ExplainedText text={area.rationale} /></p>
            {cited.length > 0 && <SourceList sources={cited} />}
            {(!starter || proposal.id === 'interview') && <Link href="/dashboard/perfil">Revisar mi perfil <ArrowUpRight size={16} aria-hidden="true" /></Link>}
          </div>}>
          <div className={styles.offer} key={(current?.key ?? 'none') + history} aria-live="polite">
            <h2>{offer.lead} <b>{offer.title}</b></h2>
            {offer.text && <p><ExplainedText text={offer.text} /></p>}
            {proposal && area && <button type="button" className={styles.source} aria-expanded={showWhy} aria-controls={title + '-why'} onClick={() => setShowWhy(!showWhy)}>
              {area.sources?.length ? <SourceTags ids={area.sources} sources={context?.sources} /> : '¿Por qué esta?'}<CaretDown size={16} aria-hidden="true" />
            </button>}
            {error && <p role="alert">{error}</p>}
            <div className={styles.actions} role="group" aria-label="Cómo querés seguir">
              {proposal ? <>
                {finished
                  ? <button type="button" className="act" onClick={() => talk.current?.draft(triedDraft(proposal.title))}>Contar cómo me fue</button>
                  : <button type="button" className="act" onClick={() => talk.current?.ask(`Ayudame a empezar con esta actividad: ${proposal.title}.`)}>Ayudame a empezar</button>}
                {!finished && <button type="button" className="quiet-act" onClick={() => talk.current?.draft(triedDraft(proposal.title))}>Ya lo probé</button>}
                <button type="button" className={styles.plain} onClick={() => talk.current?.draft('')}>Hoy prefiero otra cosa</button>
              </> : !history ? <button type="button" className="quiet-act" onClick={() => onHistory(true)}><User size={18} weight="fill" aria-hidden="true" /> Volver a usar mi historia</button>
                : retry ? <button type="button" className="act" onClick={retry}>Volver a cargar</button>
                : !loading && <Link href={withdrawn ? '/dashboard/perfil' : '/plan'} className="act">{withdrawn ? 'Revisar mi entrevista' : 'Ir a actividades'} <ArrowRight size={18} aria-hidden="true" /></Link>}
            </div>
          </div>
        </Stage>

        {proposal && <div className={styles.more}>
          <ActivitySteps goals={steps} saving={saving} onToggle={goal => {
            if (!current || !area) return;
            choose(current.key);
            onToggle(area.id, proposal.id, goal);
          }} note={starter ? 'Práctica libre. Las marcas duran hasta recargar.' : error ? 'Revisá el aviso de guardado.'
            : example ? 'Ejemplo. Las marcas duran hasta recargar.' : 'Las marcas se guardan en tu plan.'} />
          {alternatives.length > 0 && <div className={styles.others}>
            <h3>Otras para hoy <button type="button" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}><Rows size={17} aria-hidden="true" /> Elegir otra</button></h3>
            <ul>{alternatives.map(({ action:other, key }) => <li key={key}><button type="button" aria-label={'Elegir ' + other.title} onClick={() => pick(key)}>
              <LampDisc figure={activityIllustration(other.title)} /><span>{other.title}</span><ArrowRight size={18} aria-hidden="true" />
            </button></li>)}</ul>
          </div>}
        </div>}

        <dialog className={`window ${styles.library}`} ref={dialog} aria-labelledby={title}>
          <header><h2 id={title}>Elegí una actividad</h2><button type="button" onClick={() => dialog.current?.close()} aria-label="Cerrar actividades"><X size={20} /></button></header>
          {areas.filter(group => group.actions.length).map(group => <section key={group.id}>
            <h3>{group.name}</h3>
            {items.filter(item => item.area.id === group.id).map(item => {
              const goals = item.action.microGoals;
              const count = goals.filter(goal => goal.completed).length;
              return <button type="button" key={item.key} aria-pressed={item === current} onClick={() => pick(item.key)}>
                <LampDisc figure={activityIllustration(item.action.title)} />
                <span>{item.action.title}{goals.length > 0 && <small>{count} de {goals.length} pasos</small>}</span>
                {item === current ? <Check size={20} aria-hidden="true" /> : <ArrowRight size={18} aria-hidden="true" />}
              </button>;
            })}
          </section>)}
          <Link href="/plan">{starter ? 'Ir a mi plan' : 'Abrir el plan completo'} <ArrowUpRight size={17} aria-hidden="true" /></Link>
        </dialog>
      </section>
      <section className={styles.chat} aria-label="Conversación de hoy">{chat(talk, action?.title, finished)}</section>
    </div>
  </div>;
}
