'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight } from '@phosphor-icons/react';
import { SourceTags } from '@/components/context/SourceTags';
import { Spread } from '@/components/context/Spread';
import { WorkspaceLink } from '@/components/layout/WorkspaceLink';
import { useViewPreference } from '@/components/layout/WorkspaceViews';
import { ProgressCount } from '@/components/motion/ProgressCount';
import { ExplainedText } from '@/components/ui/ExplainedText';
import { LampDisc } from '@/components/ui/Lamp';
import { Stage } from '@/components/ui/Stage';
import { StepDetails } from '@/components/ui/StepDetails';
import { citeableSources } from '@/lib/profile/context';
import type { Action, DevelopmentArea, PersonalContext } from '@/types';
import { ActivitySteps } from './ActivitySteps';
import { activityIllustration } from './activity-illustration';
import styles from './Activities.module.css';

export interface ActivityWorkspaceProps {
  areas: DevelopmentArea[];
  /** The answers behind each theme. Without them the sheet shows no black half. */
  context?: PersonalContext;
  onToggle: (areaId: string, actionId: string, goalId: string) => void;
  saving?: boolean;
  error?: string | null;
  footer?: ReactNode;
  example?: boolean;
}

/** White while it is only a proposal, black once the person finished it. The
 * figure gets its shadow when somebody picks it up. */
function Option({ action, countId, onOpen, entryRef }: {
  action: Action; countId: string; onOpen: () => void; entryRef: (node: HTMLButtonElement | null) => void;
}) {
  const goals = action.microGoals;
  const count = goals.filter(goal => goal.completed).length;
  const next = goals.find(goal => !goal.completed);
  return <button type="button" ref={entryRef} aria-label={`Abrir ${action.title}`} aria-describedby={countId} onClick={onOpen}
    className={styles.option} data-state={!count ? 'new' : next ? 'started' : 'done'}>
    <LampDisc figure={activityIllustration(action.title)} />
    <span className={styles.title}>{action.title}</span>
    {next && <span className={styles.next}>{count ? 'Sigue: ' : 'Empieza así: '}{next.text}</span>}
    <span className={styles.count}>
      <span className={styles.dots} aria-hidden="true">{goals.map(goal => <i key={goal.id} data-done={goal.completed || undefined} />)}</span>
      <span id={countId}>{next || !count ? `${count} de ${goals.length} pasos` : 'La hiciste'}</span>
      <ArrowRight size={20} aria-hidden="true" />
    </span>
  </button>;
}

export function ActivityWorkspace({ areas, context, onToggle, saving = false, error, footer, example = false }: ActivityWorkspaceProps) {
  const id = useId();
  const [, setCurrent] = useViewPreference('currentActivity', null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const entryRefs = useRef(new Map<string, HTMLButtonElement>());
  const headingRef = useRef<HTMLHeadingElement>(null);
  const returnScroll = useRef(0);
  const answers = context ? citeableSources(context) : [];
  const cited = (area: DevelopmentArea) => answers.filter(source => area.sources?.includes(source.id));
  const selectedArea = areas.find(area => area.actions.some(action => action.id === selectedId));
  const selected = selectedArea?.actions.find(action => action.id === selectedId);
  const options = areas.flatMap(area => area.actions);
  const goals = options.flatMap(action => action.microGoals);
  const started = options.find(action => action.microGoals.some(goal => goal.completed) && action.microGoals.some(goal => !goal.completed));
  const demo = example || process.env.NEXT_PUBLIC_DEMO_MODE === 'true';

  function open(action: Action) {
    returnScroll.current = window.scrollY;
    const area = areas.find(item => item.actions.includes(action));
    if (area) setCurrent(JSON.stringify([area.id, action.id]));
    setSelectedId(action.id);
  }
  function back() {
    setSelectedId(null);
    requestAnimationFrame(() => {
      if (window.scrollY !== returnScroll.current) window.scrollTo({ top: returnScroll.current, behavior: 'instant' });
      const origin = selectedId && entryRefs.current.get(selectedId);
      if (origin) {
        origin.focus({ preventScroll: true });
        const rect = origin.getBoundingClientRect();
        if (rect.top < 60 || rect.bottom > window.innerHeight - 72) origin.scrollIntoView?.({ block: 'nearest' });
      }
    });
  }

  useEffect(() => {
    if (!selectedId || !headingRef.current) return;
    headingRef.current.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [selectedId]);

  if (selected && selectedArea) {
    const finished = selected.microGoals.length > 0 && selected.microGoals.every(goal => goal.completed);
    const said = cited(selectedArea);
    return <section className={styles.focus} aria-label="Actividad elegida">
      <h1 className="sr-only">Actividades</h1>
      <div className={styles.way}>
        <button type="button" onClick={back}><ArrowLeft size={19} aria-hidden="true" /> Volver a actividades</button>
        <WorkspaceLink href="/dashboard">Seguir en Hoy <ArrowRight size={19} aria-hidden="true" /></WorkspaceLink>
      </div>
      {error && <p role="alert" className={styles.alert}>{error}</p>}
      <Stage figure={activityIllustration(selected.title)} priority>
        <p className={styles.theme}>{selectedArea.name}</p>
        <h2 ref={headingRef} tabIndex={-1}><b>{selected.title}</b></h2>
        <p><ExplainedText text={selected.description} /></p>
      </Stage>
      <div className={styles.below}>
        <ActivitySteps goals={selected.microGoals} saving={saving} onToggle={goal => onToggle(selectedArea.id, selected.id, goal)}
          note={demo ? 'Ejemplo. Las marcas duran hasta recargar.' : 'Las marcas se guardan en tu cuenta. Podés sacarlas cuando quieras.'} />
        {finished && <aside aria-labelledby={id + '-after'} className={styles.after}>
          <h3 id={id + '-after'}>Al terminar</h3>
          <p>¿Qué pasó que <b>no esperabas</b>?</p>
          <WorkspaceLink className="act" href="/dashboard">Contarlo en Hoy <ArrowRight size={19} aria-hidden="true" /></WorkspaceLink>
        </aside>}
      </div>
      <Spread title={<>Porque <b>contaste</b></>} sources={said} label="Respuestas detrás de esta propuesta" aria-labelledby={id + '-why'}>
        <h3 id={id + '-why'} className={styles.whyTitle}>Por qué esta actividad</h3>
        <p className={styles.why}><ExplainedText text={selectedArea.rationale} /></p>
        {!said.length && <SourceTags ids={selectedArea.sources} sources={context?.sources} />}
        {!demo && <p className={styles.small}>Lo escribió la IA a partir de tus respuestas y puede equivocarse. Si nombra una función «alta» o «débil», habla de una asociación simbólica, no de tu capacidad.</p>}
      </Spread>
    </section>;
  }

  return <section className={styles.library} aria-label="Tus actividades">
    <header className={styles.heading}>
      <h1>Actividades que salen de <b>lo que contaste</b>.</h1>
      <div className={styles.tally}>
        <span className={styles.dots} aria-hidden="true">{goals.map((goal, index) => <i key={goal.id + index} data-done={goal.completed || undefined} />)}</span>
        <div className={styles.line}>
          <p><ProgressCount value={goals.filter(goal => goal.completed).length} after={` de ${goals.length} pasos.`} /> Con uno alcanza por hoy.</p>
          {!example && <StepDetails step="activities" />}
        </div>
        {started && <button type="button" className={styles.resume} onClick={() => open(started)}>Retomar «{started.title}» <ArrowRight size={18} aria-hidden="true" /></button>}
      </div>
    </header>
    {error && <p role="alert" className={styles.alert}>{error}</p>}
    {areas.map((area, index) => <Spread key={area.id} title={<>Porque <b>contaste</b></>} sources={cited(area)} brief label={`Respuestas detrás de «${area.name}»`}
      aria-label={area.name} className={styles.sheet}>
      <h2>{area.name}</h2>
      <div className={styles.options}>
        {area.actions.map((action, i) => <Option key={action.id} action={action} countId={`${id}-${index}-${i}`} onOpen={() => open(action)}
          entryRef={node => { if (node) entryRefs.current.set(action.id, node); else entryRefs.current.delete(action.id); }} />)}
      </div>
    </Spread>)}
    <footer className={styles.bottom}>
      <p>{demo ? 'Ejemplo. Las marcas duran hasta recargar.' : 'Las marcas se guardan en tu cuenta. Cambiá cada propuesta a tu manera o dejala para otro día.'}</p>
      {footer}
    </footer>
  </section>;
}
