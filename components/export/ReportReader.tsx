'use client';

import { useEffect, useRef, useState, type RefObject, type TouchEvent } from 'react';
import { ArrowLeft, ArrowRight, CaretRight, DownloadSimple, MagnifyingGlassMinus, MagnifyingGlassPlus } from '@phosphor-icons/react';
import { Button } from '@/components/ui/Button';
import type { ReportExportData } from '@/types';
import { useAmbientMotion, MotionToggle } from '@/components/motion/AmbientMotion';
import { ReportContent } from './ReportContent';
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
  const index = reportIndex.filter(({ key }) => key === 'reading' ? data.narrative : key === 'plan' ? data.plan : true);
  const [current, setCurrent] = useState(0);
  const [actualSize, setActualSize] = useState(false);
  const [zoom, setZoom] = useState(1);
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
      const available = width / Math.max(1, root.offsetWidth);
      const cover = root.querySelector<HTMLElement>('.pdf-cover');
      const fit = active.key === 'cover' && cover ? height / Math.max(1, cover.offsetHeight) : 1;
      setZoom(Math.max(.2, Math.min(1, available, fit)));
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(box);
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
    setCurrent(value);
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
      <p>Revisá cada sección o descargá el informe completo. Guardalo en un lugar privado.</p>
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
          <div className={styles.scale} style={{ zoom: scale }}>
            <div ref={pdfRef} className="pdf-root"><ReportContent data={data} active={active.key} playback={scene.motion} /></div>
          </div>
        </div>
        <span className="sr-only" aria-live="polite">{active.name}, sección {current+1} de {index.length}</span>
      </div>
    </div>
  </div>;
}
