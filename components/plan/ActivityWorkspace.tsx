'use client';

import { m } from 'framer-motion';
import { usePageTurn } from '@/components/motion/usePageTurn';

import { ProgressCount } from '@/components/motion/ProgressCount';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Check, List, SquaresFour, CaretRight } from '@phosphor-icons/react';
import type { Action, DevelopmentArea } from '@/types';
import { InteriorPrint } from '@/components/portrait/InteriorPrint';
import { PrintSeal, type PrintSubject } from '@/components/ui/PrintSeal';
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

function subjectFor(title: string): PrintSubject {
  if (/camin|paseo|exterior|aire libre|salida|naturaleza|recorrer/i.test(title)) return 'walking';
  if (/comer|comida|cocin|sabore|alimento|desayun/i.test(title)) return 'eating';
  if (/ayuda|deleg|apoyo|asignar|agradec|acompañar|favor/i.test(title)) return 'helping';
  if (/conversa|escucha|charla|vínculo|grupo|hablar|pedir|llamar|pregunta|diálogo/i.test(title)) return 'talking';
  if (/journal|escrib|diario|registro|nota|escrit|planif|lista|carta|anot/i.test(title)) return 'writing';
  return 'pausing';
}

const prints = ['fox', 'swallows', 'bloom', 'bridge'] as const;

export function PlanPlate({ group = 0, total = 0, completed = 0, example = false, children }: {
  group?: number; total?: number; completed?: number; example?: boolean; children?: ReactNode;
}) {
  return (
    <header className={`ink-plate ${styles.plate}`}>
      <div><h1>Actividades</h1><p>{example ? 'Probá un paso y fijate qué te gustaría repetir.' : 'Elegí una propuesta de la IA para probar a tu ritmo.'}</p></div>
      <InteriorPrint subject={prints[group % prints.length]} phase={group + completed} className={styles.landscape} />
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

function Entry({ action, countId, onOpen, entryRef }: {
  action: Action; countId: string; onOpen: () => void; entryRef: (node: HTMLButtonElement | null) => void;
}) {
  const count = action.microGoals.filter(goal => goal.completed).length;
  return (
    <button type="button" ref={entryRef} aria-label={`Abrir ${action.title}`} aria-describedby={countId} onClick={onOpen} className={styles.entry}>
      <span className={styles.seal}><PrintSeal subject={subjectFor(action.title)} /></span>
      <span className={styles.entryTitle}>{action.title}</span>
      <span className={styles.description}>{action.description}</span>
      <span className={styles.count} id={countId}>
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
  const [remembered, setGroup] = useViewPreference('activityGroup', 0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const entryRefs = useRef(new Map<string, HTMLButtonElement>());
  const headingRef = useRef<HTMLHeadingElement>(null);
  const returnScroll = useRef(0);
  const selectedArea = areas.find(area => area.actions.some(action => action.id === selectedId));
  const selected = selectedArea?.actions.find(action => action.id === selectedId);
  const group = Math.max(0, Math.min(remembered, areas.length - 1));
  const options = areas.flatMap(area => area.actions);
  const goals = options.flatMap(action => action.microGoals);
  const started = options.find(action => action.microGoals.some(goal => goal.completed) && action.microGoals.some(goal => !goal.completed));
  const completedCount = goals.filter(goal => goal.completed).length;
  const demo = example || process.env.NEXT_PUBLIC_DEMO_MODE === 'true';

  function open(action: Action) {
    returnScroll.current = window.scrollY;
    const index = areas.findIndex(area => area.actions.includes(action));
    if (index >= 0) setGroup(index);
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
  function move(step: number) {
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
      <PlanPlate example={demo} group={group} total={goals.length} completed={completedCount}>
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
            <button className={styles.back} type="button" onClick={back}><ArrowLeft size={18} aria-hidden="true" />Volver a actividades</button>
            <div className={styles.opening}>
              <PrintSeal subject={subjectFor(selected.title)} />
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
          <section className={styles.library} data-compact={compact || undefined} aria-label="Tus actividades">
            <div className={styles.toolbar}>
              <h2>Elegí qué probar</h2>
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
              {areas.map((area, index) => (!compact && index !== group) ? null : (
                <section className={styles.collection} key={area.id} aria-label={area.name}>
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
