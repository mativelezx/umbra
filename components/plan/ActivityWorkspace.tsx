'use client';

import { NightSky } from '@/components/motion/NightSky';

import { m } from 'framer-motion';
import { usePageTurn } from '@/components/motion/usePageTurn';

import { ProgressCount } from '@/components/motion/ProgressCount';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Check, List, SquaresFour, CaretRight, Stack, ChatsCircle, PencilLine, CalendarCheck, Compass, Footprints, ArrowBendDownRight } from '@phosphor-icons/react';
import type { Action, DevelopmentArea } from '@/types';
import { InteriorPrint } from '@/components/portrait/InteriorPrint';
import { WorkspaceLink } from '@/components/layout/WorkspaceLink';
import { activityIllustration } from './activity-illustration';
import { PrintSeal } from '@/components/ui/PrintSeal';
import { useViewPreference } from '@/components/layout/WorkspaceViews';
import { ExplainedText } from '@/components/ui/ExplainedText';
import styles from './ActivityExperience.module.css';

export interface ActivityWorkspaceProps {
  areas: DevelopmentArea[];
  onToggle: (areaId: string, actionId: string, goalId: string) => void;
  saving?: boolean;
  error?: string | null;
  footer?: ReactNode;
  example?: boolean;
}

const prints = ['fox', 'swallows', 'bloom', 'bridge'] as const;

export function PlanPlate({ group = 0, total = 0, completed = 0, example = false, topics, children }: {
  group?: number; total?: number; completed?: number; example?: boolean; topics?: ReactNode; children?: ReactNode;
}) {
  return (
    <header className={`ink-plate ink-stage ${styles.plate}`}>
      <NightSky />
      <div><h1>Actividades</h1><p>{example ? 'Probá un paso y fijate qué te gustaría repetir.' : 'Elegí una propuesta de la IA para probar a tu ritmo.'}</p></div>
      <InteriorPrint subject={prints[group % prints.length]} phase={group + completed} className={styles.landscape} />
      {topics}
      {total > 0 && (
        <div className={styles.progress}>
          <strong><ProgressCount value={completed} after={` de ${total} pasos`} /></strong>
          <progress aria-label="Pasos completados" value={completed} max={total} />
          <p>{completed === total ? 'Terminaste las propuestas. ¿Qué te gustaría conservar?' : 'Podés hacer un solo paso y dejar los demás para otro día.'}</p>
          {children}
        </div>
      )}
    </header>
  );
}

function themeIcon(name: string) {
  if (/convers|compart|víncul|escuch|relacion|diálogo|social|comunica/i.test(name)) return ChatsCircle;
  if (/crea|aprend|escri|expresa|dibu/i.test(name)) return PencilLine;
  if (/sostener|hábito|constan|organiz|rutina|planifica/i.test(name)) return CalendarCheck;
  if (/paseo|camin|movimiento|cuerpo/i.test(name)) return Footprints;
  return Compass;
}

function TopicFilter({ areas, topic, onSelect }: {
  areas: DevelopmentArea[]; topic: string | null; onSelect: (index: number | null) => void;
}) {
  return <div className={styles.topics} role="group" aria-label="Filtrar actividades por tema">
    <button type="button" onClick={() => onSelect(null)} aria-pressed={!topic}>
      <Stack size={18} aria-hidden="true" />Todos los temas
      <span>{areas.reduce((total, area) => total + area.actions.length, 0)}</span>
    </button>
    {areas.map((area, index) => {
      const Icon = themeIcon(area.name);
      return <button type="button" key={area.id} aria-pressed={area.id === topic} onClick={() => onSelect(index)}>
        <Icon size={18} aria-hidden="true" />{area.name}<span>{area.actions.length}</span>
      </button>;
    })}
  </div>;
}

function Entry({ action, countId, onOpen, entryRef }: {
  action: Action; countId: string; onOpen: () => void; entryRef: (node: HTMLButtonElement | null) => void;
}) {
  const count = action.microGoals.filter(goal => goal.completed).length;
  const next = action.microGoals.find(goal => !goal.completed);
  return (
    <button type="button" ref={entryRef} aria-label={`Abrir ${action.title}`} aria-describedby={countId} onClick={onOpen} className={styles.entry}>
      <span className={styles.seal}><PrintSeal subject={activityIllustration(action.title)} /></span>
      <span className={styles.entryTitle}>{action.title}</span>
      <span className={styles.description}>{action.description}</span>
      {next && <span className={styles.nextStep}>
        <ArrowBendDownRight size={16} aria-hidden="true" /><span><strong>{count ? 'Próximo paso' : 'Para empezar'}</strong>{next.text}</span>
      </span>}
      <span className={styles.count} id={countId}>
        {action.microGoals.length > 0 && <span className={styles.tracks} aria-hidden="true">
          {action.microGoals.map(goal => <i key={goal.id} data-done={goal.completed || undefined} />)}
        </span>}
        {count === action.microGoals.length && count > 0 && <Check size={16} weight="bold" aria-hidden="true" />}
        {count} de {action.microGoals.length} pasos completados
      </span>
      <span className={styles.open}><ArrowRight size={19} aria-hidden="true" /></span>
    </button>
  );
}

export function ActivityWorkspace({ areas, onToggle, saving = false, error, footer, example = false }: ActivityWorkspaceProps) {
  const id = useId();
  const [compact, setCompact] = useViewPreference('compact', false);
  const [, setCurrent] = useViewPreference('currentActivity', null);
  const [remembered, setGroup] = useViewPreference('activityGroup', 0);
  const [filter, setFilter] = useViewPreference('activityTopic', null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const entryRefs = useRef(new Map<string, HTMLButtonElement>());
  const headingRef = useRef<HTMLHeadingElement>(null);
  const returnScroll = useRef(0);
  const selectedArea = areas.find(area => area.actions.some(action => action.id === selectedId));
  const selected = selectedArea?.actions.find(action => action.id === selectedId);
  const filteredArea = areas.length > 1 ? areas.find(area => area.id === filter) : undefined;
  const topic = filteredArea?.id ?? null;
  const group = Math.max(0, Math.min(remembered, areas.length - 1));
  const options = areas.flatMap(area => area.actions);
  const visibleCount = filteredArea?.actions.length ?? options.length;
  const goals = options.flatMap(action => action.microGoals);
  const started = options.find(action => action.microGoals.some(goal => goal.completed) && action.microGoals.some(goal => !goal.completed));
  const completedCount = goals.filter(goal => goal.completed).length;
  const demo = example || process.env.NEXT_PUBLIC_DEMO_MODE === 'true';

  function open(action: Action) {
    returnScroll.current = window.scrollY;
    const index = areas.findIndex(area => area.actions.includes(action));
    if (index >= 0) setGroup(index);
    if (index >= 0) setCurrent(JSON.stringify([areas[index].id, action.id]));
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
  function chooseTopic(index: number | null) {
    setFilter(index === null ? null : areas[index].id);
    if (index !== null) setGroup(index);
    setSelectedId(null);
    if (window.scrollY > 40) window.scrollTo({ top: 0, behavior: 'instant' });
  }
  function move(step: number) {
    setFilter(null);
    if (areas.length > 1) setGroup((group + step + areas.length) % areas.length);
  }

  const turn = usePageTurn(group, !compact && !selected && areas.length > 1, move);

  useEffect(() => {
    if (!selectedId || !headingRef.current) return;
    const heading = headingRef.current;
    heading.focus({ preventScroll: true });
    const bounds = heading.getBoundingClientRect();
    if (bounds.top < 76 || bounds.bottom > window.innerHeight - 96) heading.scrollIntoView?.({ block: 'center', behavior: 'auto' });
  }, [selectedId]);

  return (
    <div className={`open-spread ${styles.workspace}`}>
      <PlanPlate example={demo} group={group} total={goals.length} completed={completedCount}
        topics={areas.length > 1 ? <TopicFilter areas={areas} topic={selectedArea?.id ?? topic} onSelect={chooseTopic} /> : undefined}>
        {!selected && started && (
          <button type="button" onClick={() => open(started)} className={styles.resume}>
            Retomar {started.title}<CaretRight size={16} aria-hidden="true" />
          </button>
        )}
      </PlanPlate>
      <div className={`sheet-body ${styles.sheet}`}>
        {error && <p role="alert" className={styles.alert}>{error}</p>}
        {selected && selectedArea ? (
          <section className={styles.focus} aria-label="Actividad elegida">
            <div className={styles.breadcrumb}><button className={styles.back} type="button" onClick={back}><ArrowLeft size={18} aria-hidden="true" />Volver a actividades</button>
              {(example || !demo) && <WorkspaceLink href="/dashboard">Seguir en Hoy <ArrowRight size={16} aria-hidden="true" /></WorkspaceLink>}
            </div>
            <div className={styles.opening}>
              <PrintSeal subject={activityIllustration(selected.title)} />
              <div><p>{selectedArea.name}</p><h2 ref={headingRef} tabIndex={-1}>{selected.title}</h2></div>
            </div>
            <p className={styles.instructions}><ExplainedText text={selected.description} /></p>
            <div className={styles.stepsHeading}>
              <h3>Pasos sugeridos</h3>
              <span aria-live="polite"><ProgressCount value={selected.microGoals.filter(goal => goal.completed).length} after={` de ${selected.microGoals.length} completados`} /></span>
            </div>
            <ul className={styles.steps}>
              {selected.microGoals.map(goal => <li key={goal.id}>
                <label className="activity-step">
                  <input type="checkbox" className="peer sr-only" checked={goal.completed} disabled={saving} onChange={() => onToggle(selectedArea.id, selected.id, goal.id)} />
                  <span aria-hidden="true" className={`activity-check ${goal.completed ? 'is-checked' : ''}`}>{goal.completed && <Check size={16} weight="bold" />}</span>
                  <span><ExplainedText text={goal.text} document /></span>
                </label>
              </li>)}
            </ul>
            <p role="status" className={styles.note}>{saving ? 'Guardando el cambio…' : demo ? 'En este ejemplo, las marcas se borran al recargar.' : 'Los cambios se guardan en tu cuenta. Podés desmarcar un paso cuando quieras.'}</p>
            {selected.microGoals.length > 0 && selected.microGoals.every(goal => goal.completed) && <aside aria-label="Al terminar" className={styles.after}>
              <h3>Al terminar</h3>
              <p>¿Qué pasó que no esperabas? Pensá en el paso que más influyó y en qué cambiarías si lo repitieras.</p>
            </aside>}
            <details className="activity-rationale">
              <summary>Por qué aparece esta propuesta</summary>
              {!demo && <p>La IA generó este fundamento. Las funciones «altas», «bajas» o «débiles» son asociaciones simbólicas. No miden tus capacidades ni indican defectos. Tocá las siglas subrayadas para entenderlas.</p>}
              <p><ExplainedText text={selectedArea.rationale} /></p>
            </details>
          </section>
        ) : (
          <section className={styles.library} data-compact={compact || undefined} data-filtered={topic !== null || areas.length === 1 || undefined} aria-label="Tus actividades">
            <div className={styles.toolbar}>
              <div><h2>Elegí qué probar</h2>
                <p className={styles.scope} aria-live="polite">{topic ? 'Mostrando un tema' : 'Todos los temas'} · {visibleCount === 1 ? '1 actividad' : `${visibleCount} actividades`}</p></div>
              <div className={styles.switch} role="group" aria-label="Vista de actividades">
                <button type="button" aria-label="Galería" title="Galería" aria-pressed={!compact} onClick={() => setCompact(false)}><SquaresFour size={18} aria-hidden="true" /><span>Galería</span></button>
                <button type="button" aria-label="Lista" title="Lista" aria-pressed={compact} onClick={() => setCompact(true)}><List size={18} aria-hidden="true" /><span>Lista</span></button>
              </div>
            </div>
            {!compact && areas.length > 1 && (
              <div className={styles.pages} role="group" aria-label="Recorrer temas">
                <span aria-live="polite"><ProgressCount before="Tema " value={group + 1} after={` de ${areas.length}`} /></span>
                <div className={styles.marks} aria-hidden="true">{areas.map((area, i) => <i key={area.id} data-selected={group === i} />)}</div>
                <button type="button" aria-label="Tema anterior" onClick={() => move(-1)}><ArrowLeft size={18} aria-hidden="true" /></button>
                <button type="button" aria-label="Tema siguiente" onClick={() => move(1)}><ArrowRight size={18} aria-hidden="true" /></button>
              </div>
            )}
            <m.div className={styles.collections} {...turn}>
              {areas.map((area, index) => (
                <section className={styles.collection} key={area.id} aria-label={area.name}
                  data-other={!compact && index !== group || undefined}
                  data-excluded={!!topic && topic !== area.id || undefined}>
                  <h3>{area.name}</h3>
                  <div className={styles.options}>
                    {area.actions.map((action, i) => (
                      <Entry key={action.id} action={action} countId={`${id}-${index}-${i}-count`} onOpen={() => open(action)}
                        entryRef={node => { if (node) entryRefs.current.set(action.id, node); else entryRefs.current.delete(action.id); }} />
                    ))}
                  </div>
                </section>
              ))}
            </m.div>
            <div className={styles.bottom}>
              <p className={styles.note}>{example ? 'Las marcas duran hasta que recargues o cierres el ejemplo.' : demo ? 'Ejemplo local. Los pasos marcados se conservan solo en esta pantalla.' : 'Tu progreso queda guardado. Podés adaptar cada propuesta o dejarla para otro momento.'}</p>
              {footer}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
