'use client';

import { useEffect, useMemo, useRef, useState, type RefObject, type TouchEvent } from 'react';
import { ArrowLeft, ArrowRight, DownloadSimple, MagnifyingGlassMinus, MagnifyingGlassPlus } from '@phosphor-icons/react';
import type { ReportExportData } from '@/types';
import { Tick } from '@/components/ui/Tick';
import { ReportContent } from './ReportContent';
import { interviewForReport } from './InterviewPage';
import styles from './ReportReader.module.css';

interface Props {
  data: ReportExportData;
  pdfRef: RefObject<HTMLDivElement>;
  download: () => void;
  downloading: boolean;
  error?: string | null;
}

const reportIndex = [
  { key: 'cover', name: 'Portada' },
  { key: 'scores', name: 'Tu cuestionario' },
  { key: 'interview', name: 'Tu entrevista' },
  { key: 'reading', name: 'Tu lectura' },
  { key: 'perception', name: 'Cómo observás' },
  { key: 'decision', name: 'Cómo decidís' },
  { key: 'plan', name: 'Actividades' },
  { key: 'ml', name: 'Modelo experimental' },
  { key: 'notes', name: 'Tus notas' },
];

/** Only the preview's outer viewport applies zoom and section visibility.
 * html2pdf gets the unscaled root with every section, regardless of selection. */
export function ReportReader({ data, pdfRef, download, downloading, error }: Props) {
  const available = useMemo(() => interviewForReport(data.profile), [data.profile]);
  const [includedVersion, setIncludedVersion] = useState<string | null>(null);
  const version = data.profile.id + '/' + data.profile.updatedAt;
  const interview = includedVersion === version ? available : null;
  const index = reportIndex.filter(({ key }) => {
    if (key === 'interview') return !!interview;
    if (key === 'reading') return !!data.narrative;
    if (key === 'plan') return !!data.plan;
    return true;
  });
  const [selected, setSelected] = useState('cover');
  const current = Math.max(0, index.findIndex(section => section.key === selected));
  const [actualSize, setActualSize] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [sheetSize, setSheetSize] = useState({ width: 688, height: 926 });
  const frame = useRef<HTMLDivElement>(null);
  const preview = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const active = index[current] ?? index[0];

  useEffect(() => {
    const box = frame.current;
    const root = pdfRef.current;
    if (!box || !root) return;
    const resize = () => {
      const width = box.clientWidth - 12;
      const height = box.clientHeight - 10;
      // Measure the full-size sheet, never a zoomed DOM subtree. WebKit's
      // minimum type size otherwise changes wrapping as the page shrinks.
      const available = width / Math.max(1, root.offsetWidth);
      const fullWidth = root.offsetWidth;
      const fullHeight = root.offsetHeight;
      setSheetSize(previous => previous.width === fullWidth && previous.height === fullHeight
        ? previous : { width: fullWidth, height: fullHeight });
      const cover = root.querySelector<HTMLElement>('.pdf-cover');
      const fit = active.key === 'cover' && cover ? height / Math.max(1, cover.offsetHeight) : 1;
      setZoom(Math.max(.2, Math.min(1, available, fit)));
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(box);
    observer.observe(root);
    const sheet = root.querySelector<HTMLElement>('[data-current]');
    if (sheet) observer.observe(sheet);
    return () => observer.disconnect();
  }, [pdfRef, active.key]);

  useEffect(() => {
    const view = preview.current;
    if (!view) return;
    view.scrollTo(0,0);
    if (actualSize || typeof view.animate !== 'function' || !matchMedia('(prefers-reduced-motion: no-preference)').matches) return;
    const focus = view.animate([{ filter: 'blur(12px)', opacity: .3 }, { filter: 'blur(0)', opacity: 1 }],
      { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' });
    return () => focus.cancel();
  }, [current, actualSize]);

  function choose(value: number) {
    if (value < 0 || value >= index.length || value === current) return;
    setSelected(index[value].key);
  }

  function swipe(event: TouchEvent<HTMLDivElement>) {
    const initial = touch.current;
    touch.current = null;
    if (!initial || actualSize || event.touches.length || document.getSelection()?.toString()) return;
    const x = event.changedTouches[0].clientX - initial.x;
    const y = event.changedTouches[0].clientY - initial.y;
    if (Math.abs(x) > Math.max(56, 1.7 * Math.abs(y))) choose(current + (x < 0 ? 1 : -1));
  }

  const scale = actualSize ? 1 : zoom;
  return <div className={styles.desk}>
    <div className={styles.info}>
      <h1>Un informe <b>para llevarte</b>.</h1>
      <p>Junta en un PDF tu cuestionario, la lectura y las actividades. Lo que hablaste en el chat no entra.</p>
      {available && <Tick className={styles.include} checked={!!interview} disabled={downloading} onChange={event => {
        setIncludedVersion(event.target.checked ? version : null);
        if (event.target.checked) setSelected('interview');
        else if (selected === 'interview') setSelected('cover');
      }}>
        Incluir lo que conté en la entrevista
        <small>{available.linked.length === 1 ? 'Suma la respuesta citada' : `Suma las ${available.linked.length} respuestas citadas`} y tus aclaraciones.</small>
      </Tick>}
      <button type="button" className="act" onClick={download} disabled={downloading}>
        <DownloadSimple size={20} aria-hidden="true" /> {downloading ? 'Preparando el PDF…' : 'Descargar PDF'}
      </button>
      {error && <p role="alert">{error}</p>}
      <p className={styles.care}>Es personal. Guardalo donde solo lo veas vos.</p>
      <span className="sr-only" role="status">{downloading ? 'Generando el PDF completo…' : ''}</span>
      <nav aria-label="Secciones del informe">
        <h2>Qué trae</h2>
        {index.map(({ key, name }, i) => (
          <button key={key} onClick={() => choose(i)} type="button" aria-current={current === i ? 'step' : undefined}>{name}</button>
        ))}
      </nav>
    </div>
    <div className={styles.book}>
      <div className={styles.controls}>
        <button type="button" aria-label="Sección anterior del informe" disabled={current === 0} onClick={() => choose(current - 1)}><ArrowLeft size={20} /></button>
        <label>
          <select value={current} aria-label="Ver sección del informe" onChange={event => choose(Number(event.target.value))}>
            {index.map(({ key, name }, i) => <option key={key} value={i}>{i+1} de {index.length} · {name}</option>)}
          </select>
        </label>
        <button type="button" aria-label="Sección siguiente del informe" disabled={current === index.length - 1} onClick={() => choose(current + 1)}><ArrowRight size={20} /></button>
        <button type="button" aria-label={actualSize ? 'Ajustar al espacio disponible' : 'Ver al 100 %'} title={actualSize ? 'Ajustar' : 'Ver al 100 %'} aria-pressed={actualSize} onClick={() => setActualSize(!actualSize)}>
          {actualSize ? <MagnifyingGlassMinus size={20} /> : <MagnifyingGlassPlus size={20} />}
        </button>
      </div>
      <div className={styles.surface} ref={frame}>
        <div className={`report-preview ${styles.preview}`} role="region" aria-label="Vista previa del informe A4" tabIndex={0} ref={preview}
          onTouchStart={event => { touch.current = event.touches.length === 1 ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null; }}
          onTouchEnd={swipe}
          onTouchCancel={() => { touch.current = null; }}
          onKeyDown={event => {
            if (actualSize || event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return;
            if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
            event.preventDefault();
            choose(current + (event.key === 'ArrowLeft' ? -1 : 1));
          }}>
          <div className={styles.bounds} style={{ width: Math.ceil(sheetSize.width * scale), height: Math.ceil(sheetSize.height * scale) }}>
            <div className={styles.scale} style={{ transform: `scale(${scale})` }}>
              <div ref={pdfRef} className="pdf-root"><ReportContent data={data} active={active.key} interview={interview} /></div>
            </div>
          </div>
        </div>
        <span className="sr-only" aria-live="polite">{active.name}, sección {current+1} de {index.length}</span>
      </div>
    </div>
  </div>;
}
