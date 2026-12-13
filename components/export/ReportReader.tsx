'use client';

import { useEffect, useMemo, useRef, useState, type RefObject, type TouchEvent } from 'react';
import { ArrowLeft, ArrowRight, CaretRight, DownloadSimple, MagnifyingGlassMinus, MagnifyingGlassPlus } from '@phosphor-icons/react';
import { Button } from '@/components/ui/Button';
import type { ReportExportData } from '@/types';
import { useAmbientMotion, MotionToggle } from '@/components/motion/AmbientMotion';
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
  const scene = useAmbientMotion();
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
    if (scene.paused || actualSize || typeof view.animate !== 'function' || !matchMedia('(prefers-reduced-motion: no-preference)').matches) return;
    const turn = view.animate([
      { transform: 'perspective(920px) rotateY(-8deg) translateX(12px)', opacity: .52 },
      { transform: 'perspective(920px) rotateY(0) translateX(0)', opacity: 1 },
    ], { duration: 430, easing: 'cubic-bezier(.15,.74,.17,1)' });
    return () => turn.cancel();
  }, [current, actualSize, scene.paused]);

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
      <h1>Tu informe en PDF</h1>
      <p>El chat queda fuera del PDF. Guardá el informe en un lugar privado.</p>
      {available && <label className={styles.include}>
        <input type="checkbox" checked={!!interview} disabled={downloading} onChange={event => {
          setIncludedVersion(event.target.checked ? version : null);
          if (event.target.checked) setSelected('interview');
          else if (selected === 'interview') setSelected('cover');
        }} />
        <span>Incluir la propuesta de la entrevista
          <small>{available.linked.length === 1 ? 'Agrega la respuesta citada' : `Agrega las ${available.linked.length} respuestas citadas`} y tus aclaraciones.</small>
        </span>
      </label>}
      <nav aria-label="Secciones del informe">
        {index.map(({ key, name }, i) => (
          <button key={key} onClick={() => choose(i)} type="button" aria-current={current === i ? 'step' : undefined}>
            <span aria-hidden="true">{String(i+1).padStart(2,'0')}</span>{name}
            <CaretRight size={15} aria-hidden="true" />
          </button>
        ))}
      </nav>
      <Button onClick={download} loading={downloading} size="lg"><DownloadSimple size={18} aria-hidden="true" />Descargar PDF</Button>
      {error && <p role="alert">{error}</p>}
      <span className="sr-only" role="status">{downloading ? 'Generando el PDF completo…' : ''}</span>
    </div>
    <div className={styles.book} ref={scene.ref}>
      <div className={styles.controls}>
        <button type="button" aria-label="Sección anterior del informe" disabled={current === 0} onClick={() => choose(current - 1)}><ArrowLeft size={19} /></button>
        <label>
          <select value={current} aria-label="Ver sección del informe" onChange={event => choose(Number(event.target.value))}>
            {index.map(({ key, name }, i) => <option key={key} value={i}>{i+1} / {index.length} · {name}</option>)}
          </select>
        </label>
        <button type="button" aria-label="Sección siguiente del informe" disabled={current === index.length - 1} onClick={() => choose(current + 1)}><ArrowRight size={19} /></button>
        {active.key === 'cover' && <MotionToggle scene={scene} />}
        <button type="button" aria-label={actualSize ? 'Ajustar al espacio disponible' : 'Ver al 100 %'} title={actualSize ? 'Ajustar' : 'Ver al 100 %'} aria-pressed={actualSize} onClick={() => setActualSize(!actualSize)}>
          {actualSize ? <MagnifyingGlassMinus size={20} /> : <MagnifyingGlassPlus size={20} />}
          <span>{Math.round(scale * 100)} %</span>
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
              <div ref={pdfRef} className="pdf-root"><ReportContent data={data} active={active.key} playback={scene.motion} interview={interview} /></div>
            </div>
          </div>
        </div>
        <span className="sr-only" aria-live="polite">{active.name}, sección {current+1} de {index.length}</span>
      </div>
    </div>
  </div>;
}
