'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { ArrowRight, ArrowUpRight, BookOpen, CalendarBlank, CaretLeft, CaretRight, Check, Footprints, ListChecks, Question, Rows, X } from '@phosphor-icons/react';
import { WorkspaceLink as Link } from '@/components/layout/WorkspaceLink';
import { useViewPreference } from '@/components/layout/WorkspaceViews';
import { PrintSeal } from '@/components/ui/PrintSeal';
import { activityIllustration } from '@/components/plan/activity-illustration';
import { NightSky } from '@/components/motion/NightSky';
import { MotionToggle, useAmbientMotion } from '@/components/motion/AmbientMotion';
import { ExplainedText } from '@/components/ui/ExplainedText';
import type { DevelopmentArea } from '@/types';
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
    <h1>{hello}{firstName ? ', ' + firstName : ''}.</h1>
    <span><CalendarBlank size={16} aria-hidden="true" />{day ? day[0].toLocaleUpperCase('es') + day.slice(1) : 'Hoy'}</span>
  </header>;
}

interface TodayProps {
  firstName?: string | null;
  areas: DevelopmentArea[];
  loading?: boolean;
  saving?: boolean;
  error?: string | null;
  retry?: () => void;
  example?: boolean;
  starter?: boolean;
  withdrawn?: boolean;
  onToggle: (areaId: string, actionId: string, goalId: string) => void;
  chat: (activity?: string, finished?: boolean) => ReactNode;
}

export function Today({ firstName, areas, onToggle, chat, loading, saving, error, retry, example, withdrawn, starter }: TodayProps) {
  const field = useAmbientMotion();
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const [selected, choose] = useViewPreference('currentActivity', null);
  const [, selectGroup] = useViewPreference('activityGroup', 0);
  const [, selectTopic] = useViewPreference('activityTopic', null);
  const [showWhy, setShowWhy] = useState(false);
  const items = areas.flatMap(area => area.actions.map(action => ({ area, action, key: JSON.stringify([area.id,action.id]) })));
  const current = items.find(item => item.key === selected) ??
    items.find(item => item.action.microGoals.some(goal => goal.completed) && item.action.microGoals.some(goal => !goal.completed)) ??
    items.find(item => item.action.microGoals.some(goal => !goal.completed)) ?? items[0];
  const index = items.indexOf(current);
  const alternatives = [...items.slice(index + 1), ...items.slice(0,Math.max(0,index))].filter(item =>
    !item.action.microGoals.length || item.action.microGoals.some(step => !step.completed)).slice(0,2);
  const { area, action } = current ?? {};
  const steps = action?.microGoals ?? [];
  const done = steps.filter(step => step.completed).length;
  const finished = !saving && steps.length > 0 && done === steps.length;
  function pick(key: string) {
    choose(key);
    const next = items.find(item => item.key === key);
    if (next && !starter) {
      selectGroup(areas.indexOf(next.area));
      selectTopic(null);
    }
    setShowWhy(false);
    dialog.current?.close();
  }
  function move(offset: number) {
    pick(items[(index + offset + items.length) % items.length].key);
  }
  return <div className={styles.today} data-daily="">
    <DayTitle firstName={firstName} />
    <div className={styles.desk}>
      <section aria-label="Actividad de hoy" className={styles.activity}>
        <div ref={field.ref} data-scene-motion={field.motion} className={styles.cover}>
          <NightSky />
          <div className={styles.window} aria-hidden="true" />
          <div className={styles.stars} aria-hidden="true"><i /><i /><i /></div>
          <div className={styles.coverTop}>
            <span><Footprints size={16} aria-hidden="true" /> {starter ? 'Práctica libre' : 'Actividad de hoy'}</span>
            {items.length > 1 ? <button type="button" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
              <Rows size={17} aria-hidden="true" /> Elegir otra
            </button> : null}
            <MotionToggle scene={field} />
          </div>
          <div key={current?.key ?? 'empty'} className={styles.caption} aria-live="polite">
            <h2>{action?.title ?? (loading ? 'Buscando tus actividades…' : retry ? 'Tus actividades' : withdrawn ? 'Elegí cómo seguir' : '¿Qué querés probar?')}</h2>
          </div>
          {items.length > 1 && <div className={styles.pager}>
            <button type="button" onClick={() => move(-1)} aria-label="Actividad anterior"><CaretLeft size={16} /></button>
            <span>Actividad {index + 1} de {items.length}</span>
            <button type="button" onClick={() => move(1)} aria-label="Actividad siguiente"><CaretRight size={16} /></button>
          </div>}
        </div>
        <div className={styles.paper}>
          {error && <p role="alert">{error}</p>}
          {current ? <div className={styles.task} key={current.key}>
            <p className={styles.topic}>{area.name}</p>
            <div className={styles.intro}>
              <p><ExplainedText text={action.description} /></p>
              <button type="button" aria-expanded={showWhy} aria-controls={title + '-why'} onClick={() => setShowWhy(!showWhy)}>
                <Question size={17} aria-hidden="true" /> ¿Por qué?
              </button>
            </div>
            <div id={title + '-why'} hidden={!showWhy} className={styles.why}>
              <p><ExplainedText text={area.rationale} /></p>
              {(!starter || action.id === 'interview') && <Link href="/dashboard/perfil"><BookOpen size={16} aria-hidden="true" /> Revisar mi perfil <ArrowUpRight size={15} aria-hidden="true" /></Link>}
            </div>
            {steps.length > 0 && <>
              <div className={styles.progress}>
                <h3><ListChecks size={17} aria-hidden="true" />{finished ? 'Actividad completa' : 'Pasos'}</h3>
                <div aria-hidden="true">{steps.map(step => <i data-checked={step.completed} key={step.id} />)}</div>
                <span>{done} de {steps.length}</span>
              </div>
              <ul className={styles.steps}>{steps.map(goal => <li key={goal.id}>
                <label className="activity-step">
                  <input type="checkbox" className="peer sr-only" checked={goal.completed} disabled={saving} onChange={() => {
                    choose(current.key);
                    onToggle(area.id, action.id, goal.id);
                  }} />
                  <span aria-hidden="true" className={`activity-check ${goal.completed ? 'is-checked' : ''}`}>{goal.completed && <Check size={15} weight="bold" />}</span>
                  <span><ExplainedText text={goal.text} document /></span>
                </label>
              </li>)}</ul>
            </>}
            {finished && <p className={styles.finish}>¿Qué harías distinto la próxima vez? Podés conversarlo en el chat.</p>}
          </div> : !loading && <div className={styles.empty}>
            <p>{withdrawn ? 'Apartaste la entrevista y sus propuestas. Podés conversar sin ellas o volver a incluirlas desde tu perfil.' :
              error ? 'Podés revisar el plan desde Actividades o seguir en el chat.' :
              'Podés pedir propuestas a partir de tu lectura o empezar por una conversación. Vos elegís qué hacer y cuándo.'}</p>
            {retry && <button className={styles.retry} type="button" onClick={retry}>Volver a cargar</button>}
            <Link href={withdrawn ? '/dashboard/perfil' : '/plan'}>{withdrawn ? 'Revisar mi entrevista' : 'Ir a actividades'} <ArrowRight size={16} /></Link>
          </div>}
          {!!alternatives.length && !showWhy && <div className={styles.alternatives}>
            <h3>Otras actividades</h3>
            <div>{alternatives.map(({ action:other, key }) => <button type="button" key={key}
              aria-label={'Elegir ' + other.title} onClick={() => pick(key)}>
              <PrintSeal subject={activityIllustration(other.title)} />
              <span>{other.title}<small>{other.microGoals.length ? other.microGoals.filter(goal => goal.completed).length + ' de ' + other.microGoals.length + ' pasos' : 'Ver actividad'}</small></span>
              <CaretRight size={15} aria-hidden="true" />
            </button>)}</div>
          </div>}
          {current && <footer className={styles.foot}>
            <span role="status">{starter ? 'Práctica libre · las marcas duran hasta recargar.' : saving ? 'Guardando el cambio…' : retry ? 'Todavía no se pudo leer tu plan.' : error ? 'Revisá el aviso de guardado.' :
              example ? 'Ejemplo · las marcas duran hasta recargar.' : 'Los pasos se guardan en tu plan.'}</span>
            <Link href="/plan">{starter ? 'Ver mi plan' : 'Ver actividades'} <ArrowUpRight size={16} aria-hidden="true" /></Link>
          </footer>}
        </div>
        <dialog className={styles.library} ref={dialog} aria-labelledby={title}>
          <header><h2 id={title}>Elegí una actividad</h2><button type="button" onClick={() => dialog.current?.close()} aria-label="Cerrar actividades"><X size={19} /></button></header>
          {areas.filter(group => group.actions.length).map(group => <section key={group.id}>
            <h3>{group.name}</h3>
            {items.filter(item => item.area.id === group.id).map(item => {
              const goals = item.action.microGoals;
              const count = goals.filter(goal => goal.completed).length;
              return <button type="button" key={item.key} aria-pressed={item === current} onClick={() => pick(item.key)}>
                <span>{item.action.title}</span>
                {goals.length > 0 && <small>{count} de {goals.length} pasos</small>}
                {item === current ? <Check size={19} /> : <ArrowRight size={18} />}
              </button>;
            })}
          </section>)}
          <Link href="/plan">{starter ? 'Ir a mi plan' : 'Abrir el plan completo'} <ArrowUpRight size={17} /></Link>
        </dialog>
      </section>
      <section className={styles.chat} aria-label="Conversación de hoy">{chat(action?.title, finished)}</section>
    </div>
  </div>;
}
