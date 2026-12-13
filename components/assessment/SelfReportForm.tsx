'use client';

import { ProgressCount } from '@/components/motion/ProgressCount';

import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check } from '@phosphor-icons/react';
import { InkPrint } from '@/components/motion/InkPrint';
import { InkSeal } from '@/components/ui/InkSeal';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/lib/providers/auth-context';
import { BFI2S_ATTRIBUTION, BFI2S_CHOICES, BFI2S_ITEMS, BFI2S_SOURCE, BFI2S_VERSION, createSelfReport, extractSelfReport } from '@/lib/assessment/bfi2s';
import type { BigFiveSelfReport } from '@/types';
import { SelfReportSummary } from './SelfReportSummary';
import styles from './SelfReport.module.css';

const blocks = ['moon', 'seed', 'leaf', 'flight', 'dawn'] as const;

type Props = { onContinue: () => void } & (
  | { localOnly: true; profileId?: never; existing?: never }
  | { localOnly?: false; profileId: string; existing?: boolean }
);
export function SelfReportForm({ profileId, onContinue, existing = false, localOnly = false }: Props) {
  const { user } = useAuth();
  const owner = useRef(user?.id);
  const active = useRef(true);
  const abort = useRef<AbortController | null>(null);
  const demo = process.env.NEXT_PUBLIC_DEMO_MODE === 'true';
  const [page, setPage] = useState(-1);
  const [answers, setAnswers] = useState<(number | null)[]>(Array(30).fill(null));
  const [accepted, setAccepted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<BigFiveSelfReport | null>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const start = useRef<HTMLElement>(null);
  useEffect(() => { active.current = true; return () => { active.current = false; abort.current?.abort(); }; }, []);
  const confirmation = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const target = result ? confirmation.current : page >= 0 || start.current?.contains(document.activeElement) ? title.current : null;
    target?.focus({ preventScroll: true });
    (result ? confirmation.current : start.current)?.closest('.workspace,main.questionnaire-page')?.scrollIntoView?.({ block: 'start', behavior: 'instant' });
  }, [page, result]);
  const currentOwner = localOnly || demo || owner.current === user?.id;
  if (!currentOwner) return <p role="status">La sesión cambió. Volvé a abrir el cuestionario desde tu cuenta.</p>;

  async function save() {
    if (saving || !accepted || answers.some(answer => answer === null)) return;
    setSaving(true); setError(null);
    try {
      if (localOnly || demo) { setResult(createSelfReport(answers, new Date().toISOString())); return; }
      abort.current = new AbortController();
      const response = await fetch('/api/self-report', { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: abort.current.signal, body: JSON.stringify({ profileId, instrument: BFI2S_VERSION, answers, accepted: true }) });
      const body = await response.json();
      if (!active.current) return;
      const report = extractSelfReport({ selfReport: body.data?.selfReport });
      if (!response.ok || !body.ok || !report) {
        setError(body.error === 'session_expired' ? 'Tu sesión venció. Iniciá sesión de nuevo antes de guardar.' : body.error === 'profile_changed' ? 'Tu perfil cambió mientras guardabas. Revisá tu cuenta y reintentá.' : 'No pudimos guardar. Tus respuestas siguen en esta pantalla; podés reintentar.');
        return;
      }
      setResult(report);
    } catch { if (active.current) setError('No pudimos conectar. Tus respuestas siguen acá; probá guardar otra vez.'); }
    finally { if (active.current) setSaving(false); }
  }

  if (result) return <div ref={confirmation} tabIndex={-1} className={styles.finish} data-assessment="result">
    <header><InkSeal motif="dawn" size={42} />
      <div><h1>Tu cuestionario</h1>
        <p role="status" className={styles.confirmation}><Check size={16} aria-hidden="true" />{localOnly ? 'Solo en esta pestaña. Tus respuestas no se enviaron a una cuenta ni a la IA.' : demo ? 'Resultado de esta prueba local. No se guardó en una cuenta.' : 'Tus respuestas quedaron guardadas.'}</p>
      </div>
    </header>
    <SelfReportSummary report={result} showRetake={false} localOnly={localOnly} />
    {localOnly ? <div className={styles.actions}>
      <Button onClick={() => { setResult(null); setPage(5); }}>Revisar y cambiar respuestas</Button>
      <Button variant="ghost" onClick={onContinue}>Borrar y salir</Button>
    </div> : <Button onClick={onContinue}>Continuar <ArrowRight size={18} /></Button>}
  </div>;

  if (page === 5) return <section ref={start} className={`${styles.form} ${styles.review}`} data-assessment="review">
    <div className={styles.print}>
      <div>
        <h1 ref={title} tabIndex={-1}>Revisá tus respuestas</h1>
        <p>Completaste las 30 afirmaciones. Todavía podés cambiar cualquier elección.</p>
      </div>
      <InkPrint art="libro" />
      <p className={styles.boundary}>{localOnly ? 'El cálculo se hace en tu navegador. Al salir se descartan las respuestas.' : demo ? 'Este ejemplo no guarda respuestas.' : existing ? 'Al guardar, vas a reemplazar el cuestionario anterior.' : 'Se guardan las 30 respuestas y los cinco promedios en tu cuenta.'}</p>
    </div>
    <div className={styles.revise}>
      <h2>Cómo te describiste</h2>
      <p>Abrí un bloque para leer las frases y ajustar tus elecciones. Si una respuesta varía según el contexto, elegí la que mejor te describa en general.</p>
      <div className={styles.reviewList}>
        {blocks.map((motif, group) => <details key={motif} name="review-group">
          <summary><InkSeal motif={motif} size={30} />Bloque {group + 1}<span>{group * 6 + 1} a {(group + 1) * 6}</span></summary>
          {BFI2S_ITEMS.slice(group * 6, group * 6 + 6).map((item, i) => {
            const position = group * 6 + i;
            return <label key={position}>
              <span>{position + 1}. {item}</span>
              <select aria-label={`${position + 1}. ${item}`} value={answers[position] ?? ''} disabled={saving}
                onChange={event => {
                  const next = Number(event.target.value);
                  setAnswers(previous => previous.map((answer, j) => j === position ? next : answer));
                }}>
                {BFI2S_CHOICES.map((choice, k) => <option value={k + 1} key={choice}>{k + 1} · {choice}</option>)}
              </select>
            </label>;
          })}
        </details>)}
      </div>
      {error && <p role="alert" className={styles.error}>{error}</p>}
      <div className={styles.actions}>
        <Button variant="secondary" type="button" disabled={saving} onClick={() => { setPage(4); setError(null); }}><ArrowLeft size={18} />Volver</Button>
        <Button type="button" loading={saving} onClick={() => void save()}>{localOnly ? 'Ver mis cinco tarjetas' : demo ? 'Ver mi resultado local' : 'Guardar y ver mi resultado'} <ArrowRight size={18} /></Button>
        <Button variant="ghost" type="button" disabled={saving} onClick={onContinue}>{localOnly ? 'Borrar y salir' : 'Salir sin guardar'}</Button>
      </div>
    </div>
  </section>;

  const count = answers.filter(answer => answer !== null).length;
  return <section ref={start} className={styles.form} data-assessment={page === -1 ? 'intro' : 'items'}>
    {page === -1 ? <>
      <div className={styles.print}>
        <div>
          <h1 ref={title} tabIndex={-1}>{localOnly ? '¿Cómo te describís?' : 'Tu voz también tiene una medida.'}</h1>
          <p>{localOnly ? '30 frases sobre vos. Al terminar vas a poder explorar cinco tarjetas con tus respuestas y el cálculo de cada promedio.' : 'Respondé 30 afirmaciones sobre cómo te describís habitualmente. Tus respuestas definen los cinco promedios de tu cuestionario Big Five.'}</p>
        </div>
        <InkPrint art="laguna" priority />
        <p className={styles.boundary}>{localOnly ? 'Cuestionario Big Five · BFI-2-S en español. Uso académico. No es una evaluación clínica.' : 'No es una evaluación clínica. Completarlo no valida la estimación experimental del modelo.'}</p>
      </div>
      <div className={styles.instructions}>
        <h2>{localOnly ? 'Respondé a tu ritmo.' : 'Vos decidís si sumarlo.'}</h2>
        <p>Pensá en cómo solés actuar, incluso si hoy fue un día distinto. Elegí cuánto estás de acuerdo con cada frase, sin buscar la respuesta que suene mejor. No hay respuestas correctas.</p>
        <details className={styles.source}>
          <summary>Cómo usar los cinco niveles de acuerdo</summary>
          <p>Usamos el BFI-2-S en español. Cada frase completa «Me describo como alguien…». El número expresa acuerdo con esa frase, no frecuencia ni mérito.</p>
          <ol>{BFI2S_CHOICES.map((choice, i) => <li key={choice}>{i + 1} · {choice}</li>)}</ol>
          <p>El 2 y el 4 expresan una inclinación leve. Reservá el 1 y el 5 para un desacuerdo o acuerdo fuerte. El 3 es una respuesta neutral. Ninguna opción se marca por vos.</p>
          <p>Si una frase está en negativo, respondé tal como está escrita. Umbra aplica la clave al final. Vas a poder revisar cada respuesta antes de {localOnly ? 'ver el resultado' : 'guardar'}.</p>
        </details>
        <div className={styles.consent}>
          {localOnly ? <>
            <h3>Sin cuenta y sin IA</h3>
            <p>Las respuestas quedan en la memoria de esta pestaña. Al salir o recargar se pierden. Si ya tenés un perfil en Umbra, esta prueba lo deja tal como está.</p>
            <label><input type="checkbox" checked={accepted} onChange={event => setAccepted(event.target.checked)} />Tengo 18 años o más y quiero responder en este dispositivo.</label>
          </> : <>
          <h3>Qué se guarda y quién lo usa</h3>
          <p>Guardamos tus 30 respuestas y sus cinco promedios en tu perfil de Supabase. La IA puede usar los promedios junto con lo que contaste en próximas lecturas, actividades y conversaciones.</p>
          <p>Las respuestas individuales no se envían al generador de texto ni se usan para entrenar el modelo de aprendizaje automático o sumar datos de investigación.</p>
          <p>Podés descargarlas con tus datos de cuenta, reemplazarlas al repetir el cuestionario o eliminarlas al borrar tu cuenta. Si salís o recargás antes de guardar, perdés el borrador.</p>
          {existing && <p>Esto reemplazará tu autoinforme anterior. Las lecturas y actividades anteriores quedarán fuera de la versión actual; las próximas se generarán con esta nueva referencia.</p>}
          <label><input type="checkbox" checked={accepted} onChange={event => setAccepted(event.target.checked)} />Quiero responder y autorizo este uso de mis respuestas.</label>
          </>}
        </div>
        {demo && !localOnly && <p role="status" className={styles.note}>Modo de ejemplo. Podés responder y ver el cálculo. No se guarda ni se envía nada.</p>}
        <div className={styles.actions}><Button disabled={!accepted} onClick={() => setPage(0)}>Empezar las 30 preguntas <ArrowRight size={18} /></Button><Button variant="ghost" onClick={onContinue}>{localOnly && count ? 'Borrar y salir' : 'Ahora no'}</Button></div>
        <details className={styles.source}><summary>Instrumento original y permiso de uso</summary><p>{BFI2S_ATTRIBUTION}</p><a href={BFI2S_SOURCE} target="_blank" rel="noreferrer">Ver el formulario publicado por los autores</a></details>
      </div>
    </> : <>
      <div className={styles.tracker}>
        <div className={styles.progress}>
          <span><ProgressCount value={page + 1} before="Bloque " after=" de 5" /></span>
          <span aria-live="polite"><ProgressCount value={count} after=" de 30 respondidas" /></span>
        </div>
        <progress value={count} max={30} aria-label="Afirmaciones respondidas" />
        <div className={styles.key}>
          <header className={styles.heading}>
            <InkSeal key={page} motif={blocks[page]} size={42} />
            <div><h1 ref={title} tabIndex={-1}>¿Cuánto estás de acuerdo?</h1><p>Me describo como alguien…</p></div>
          </header>
          <ol aria-hidden="true" className={styles.scaleGuide}>
            {BFI2S_CHOICES.map((label, index) => <li key={label}><b>{index + 1}</b> {label}</li>)}
          </ol>
        </div>
      </div>
      <form autoComplete="off" key={page} onSubmit={event => { event.preventDefault(); if (page < 5) setPage(page + 1); }}>
        {BFI2S_ITEMS.slice(page*6, page*6+6).map((item, index) => {
          const position = page*6+index;
          return <fieldset key={position} className={styles.question} disabled={saving}><legend><span>{position+1}.</span> {item}</legend><div className={styles.options}>
            {BFI2S_CHOICES.map((choice, choiceIndex) => <label key={choice}><input type="radio" name={`item-${position+1}`} value={choiceIndex+1} checked={answers[position] === choiceIndex+1} onChange={() => setAnswers(previous => previous.map((value, i) => i === position ? choiceIndex+1 : value))} required /><span><b aria-hidden="true">{choiceIndex+1}</b><span>{choice}</span></span></label>)}
          </div>
            <span className={styles.answerLabel} aria-hidden="true">{answers[position] ? BFI2S_CHOICES[Number(answers[position]) - 1] : 'Sin responder'}</span>
          </fieldset>;
        })}
        {error && <p role="alert" className={styles.error}>{error}</p>}
        <div className={styles.actions}><Button variant="secondary" type="button" disabled={saving} onClick={() => setPage(page-1)}><ArrowLeft size={18} />Volver</Button><Button type="submit" loading={saving} disabled={answers.slice(page*6,page*6+6).some(answer => answer === null)}>{page < 4 ? 'Siguientes 6' : 'Revisar respuestas'}<ArrowRight size={18} /></Button>
        <Button variant="ghost" type="button" disabled={saving} onClick={onContinue}>{localOnly ? 'Borrar y salir' : 'Salir sin guardar'}</Button></div>
      </form>
    </>}
  </section>;
}
