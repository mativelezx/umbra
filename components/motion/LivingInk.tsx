'use client';

import { useEffect, useRef } from 'react';

// Decorative strokes are drawn over a fixed print. Coordinates refer to a
// 1536 × 1024 artwork, including the moon, shore and the tips of the wings.
const lakes: Record<string, { moon?: [number, number, number]; water: number; span: number }> = {
  encuentro: { water: 0, span: 0 },
  condor: { moon: [1055, 206, 142], water: 0, span: 0 },
  libro: { moon: [1018, 186, 166], water: 870, span: 390 },
  laguna: { moon: [765, 246, 207], water: 886, span: 560 },
  lechuza: { water: 922, span: 328 },
  salto: { water: 884, span: 490 },
};

type Motion = 'running' | 'paused' | 'reduced';

function sky(context: CanvasRenderingContext2D, moon: [number, number, number] | undefined, seconds: number) {
  // A small flock crosses the light once every 19 seconds. Two articulated
  // wing strokes per bird, with different beats and a short gliding phase.
  for (let i = 0; i < 5; i++) {
    const progress = ((seconds + 3.6 - i * .43) % 19) / 10.8;
    if (progress > 1) continue;
    const x = 1460 - progress * 1350;
    const y = (moon ? moon[1] * .58 : 118) + 36 * Math.sin(progress * 5.8) + i * 8 + (i % 2) * 16;
    const shadow = moon && Math.hypot(x - moon[0], y - moon[1]) < moon[2];
    const beat = Math.sin(seconds * (6 + i * .18) + i) * Math.max(.12, Math.cos(seconds * 1.4 + i));
    const size = (4 - i * .36) * 3.5;
    const lift = size * (.26 + beat * .75);
    context.globalAlpha = Math.min(1, progress * 10, (1 - progress) * 9) * (shadow ? .98 : .74);
    context.fillStyle = shadow ? '#050505' : '#fff';
    context.beginPath();
    context.moveTo(x - size, y - lift);
    context.quadraticCurveTo(x - size * .45, y - lift * .85 - 2, x, y);
    context.quadraticCurveTo(x + size * .45, y - lift * .85 - 2, x + size, y - lift);
    context.quadraticCurveTo(x + size * .36, y - lift * .35, x, y + size * .34);
    context.quadraticCurveTo(x - size * .36, y - lift * .35, x - size, y - lift);
    context.fill();
  }
}

function lake(context: CanvasRenderingContext2D, line: number, span: number, seconds: number) {
  context.lineCap = 'round';
  for (let i = 0; i < 76; i++) {
    const distance = ((i * 11.193) % 1);
    const phase = seconds * (1.2 + distance) + i * 7;
    const x = 764 + (1 - distance * .5) * ((i * 51.11 % 97) / 48.5 - 1) * span + 14 * Math.sin(phase);
    const y = line + distance * 81 + 2 * Math.sin(phase * .6);
    context.globalAlpha = (.36 + .34 * Math.sin(phase)) * (1 - distance * .64);
    context.strokeStyle = i % 3 === 0 ? '#000' : '#fff';
    context.lineWidth = i % 3 === 0 ? 3 : 2;
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(x + (17 + 11 * Math.cos(phase)) * (i % 3 + .6), y);
    context.stroke();
  }
}

function falls(context: CanvasRenderingContext2D, seconds: number) {
  for (let i = 0; i < 34; i++) {
    const t = (seconds * 1.42 + i * .37) % 1;
    const v = (i % 9) * 12 + 42;
    const x = 753 + (i % 2 ? 1 : -1) * (27 + t * v);
    const y = 865 + 4 * i % 13 - (112 + i * 2) * t * (1 - t);
    context.globalAlpha = (1 - t) * .9;
    context.fillStyle = '#fff';
    context.beginPath();
    context.arc(x, y, 1 + i % 3, 0, Math.PI * 2);
    context.fill();
  }
}

function rings(context: CanvasRenderingContext2D, x: number, y: number, width: number, seconds: number) {
  for (let i = 0; i < 3; i++) {
    const t = (seconds * .32 + i / 3) % 1;
    context.globalAlpha = .85 * Math.sin(t * Math.PI);
    context.lineWidth = 3.4 - t * 2;
    context.strokeStyle = i === 1 ? '#222' : '#fff';
    context.beginPath();
    context.ellipse(x, y, 5 + t * width, 1 + t * width * .134, 0, 0, Math.PI * 2);
    context.stroke();
  }
}

function river(context: CanvasRenderingContext2D, seconds: number) {
  // Short strands descend faster towards the base of the waterfall.
  for (let i = 0; i < 17; i++) {
    const phase = ((seconds * (1.04 + (i % 3) * .14)) + i * .417) % 1;
    const x = 726 + i * 3.85;
    const y = 702 + 163 * phase * phase;
    context.globalAlpha = .78 * Math.sin(phase * Math.PI);
    context.strokeStyle = i % 3 === 0 ? '#fff' : '#171717';
    context.lineWidth = 1.4 + i % 3;
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(x + 2 * Math.sin(phase * Math.PI * 2), y + 6 + 14 * phase);
    context.stroke();
  }
}

function wind(context: CanvasRenderingContext2D, seconds: number) {
  // Thistle seeds lifted by a gust from the reeds on the river bank.
  for (let i = 0; i < 13; i++) {
    const t = (seconds * (.084 + (i % 3) * .014) + i * .321) % 1;
    const phase = seconds * (1.36 + i * .01) + i * 63;
    const x = 1480 - t * 1440 + 41 * Math.sin(phase * .75);
    const y = 753 - 194 * t - (74 + 23 * (i % 6)) * Math.sin(Math.PI * t) + 35 * Math.cos(phase);
    context.save();
    context.translate(x, y);
    context.rotate(-.7 + Math.sin(phase) * .53);
    context.globalAlpha = .94 * Math.min(1, 7 * t, 6 * (1 - t));
    context.strokeStyle = '#fff';
    context.lineWidth = 1.6;
    context.beginPath();
    context.moveTo(0, 12);
    context.quadraticCurveTo(-1, 9, 0, 0);
    for (let j = -2; j <= 2; j++) {
      context.moveTo(0, 0);
      context.quadraticCurveTo(j * 2, -5, j * 4, -8 + Math.abs(j));
    }
    context.stroke();
    context.restore();
  }
}

type Wake = { time: number; x: number; y: number };

function wake(context: CanvasRenderingContext2D, wakes: Wake[], now: number) {
  for (const mark of wakes) {
    const t = (now - mark.time) / .92;
    if (t > 1) continue;
    const x = mark.x + Math.sin(mark.x + t * 6) * t * 9;
    const y = mark.y - 52 * t;
    const size = 1 + 5 * (1 - t);
    context.save();
    context.globalCompositeOperation = 'difference';
    context.globalAlpha = (1 - t) * .96;
    context.fillStyle = '#fff';
    context.beginPath();
    context.moveTo(x, y - size * 2);
    context.quadraticCurveTo(x, y, x + size, y);
    context.quadraticCurveTo(x, y, x, y + size * 2);
    context.quadraticCurveTo(x, y, x - size, y);
    context.quadraticCurveTo(x, y, x, y - size * 2);
    context.fill();
    context.restore();
  }
  if (wakes.length && now - wakes[wakes.length - 1].time > .92) wakes.length = 0;
}

function drop(context: CanvasRenderingContext2D, seconds: number) {
  // The falling droplet passes through the engraved rings. A new one forms
  // while the previous set of waves recedes.
  const t = seconds % 4.6;
  const release = 1.65;
  const fall = .57;
  const phase = (t - release) / fall;
  context.globalAlpha = 1;
  context.fillStyle = '#000';
  context.fillRect(734, 635, 32, 62);
  if (phase < 1) {
    const radius = 10 * Math.min(1, t / release);
    const y = phase <= 0 ? 629 + 4.3 * radius : 672 + 196 * phase * phase;
    context.fillStyle = context.strokeStyle = '#fff';
    context.lineWidth = 1.8;
    if (phase < 0) {
      context.beginPath();
      context.moveTo(749, 624);
      context.lineTo(749, y);
      context.stroke();
    }
    context.beginPath();
    context.ellipse(749, y, radius, radius * (1.4 - Math.max(0, phase) * .3), 0, 0, Math.PI * 2);
    context.fill();
  }
  for (let i=0; i<3; i++) {
    const age = (t - release - fall - .42 * i + 4.6) % 4.6;
    const radius = 4 + 540 * (1 - Math.exp(-age * .65));
    context.globalAlpha = .93 * Math.max(0, 1 - age / 3.6);
    context.strokeStyle = '#fff';
    context.lineWidth = 3.4 - age * .55;
    context.beginPath();
    context.ellipse(749, 867, radius, radius * .156, 0, 0, Math.PI * 2);
    context.stroke();
  }
}

/** A bounded 24fps, transparent, decorative layer. Pausing freezes the current
 * frame, going offscreen cancels work and reduced motion removes the canvas. */
export function LivingInk({ art, motion }: { art: string; motion: Motion }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const elapsed = useRef(0);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || motion !== 'running' || !window.CanvasRenderingContext2D) return;
    const context = canvas.getContext('2d');
    if (!context) return;
    const scene = lakes[art];
    const fit = () => {
      const width = Math.min(1536, Math.max(360, Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 2))));
      canvas.width = width;
      canvas.height = Math.round(width / 1.5);
      context.setTransform(width / 1536, 0, 0, canvas.height / 1024, 0, 0);
    };
    fit();
    const observer = typeof ResizeObserver !== 'function' ? null : new ResizeObserver(fit);
    observer?.observe(canvas);
    const target = canvas.closest('button') ?? canvas.parentElement;
    const wakes: Wake[] = [];
    function trail(event: PointerEvent) {
      if (!canvas || !event.isPrimary) return;
      const bounds = canvas.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      const x = (event.clientX - bounds.left) * 1536 / bounds.width;
      const y = (event.clientY - bounds.top) * 1024 / bounds.height;
      if (x < 0 || x > 1536 || y < 0 || y > 1024) return;
      const latest = wakes[wakes.length - 1];
      if (latest && Math.hypot(x - latest.x, y - latest.y) < 42) return;
      wakes.push({ x, y, time: elapsed.current });
      if (wakes.length > 8) wakes.shift();
    }
    target?.addEventListener('pointermove', trail, { passive: true });
    let last = performance.now();
    let id = 0;
    function frame(now: number) {
      id = requestAnimationFrame(frame);
      if (!context || now - last < 40) return;
      elapsed.current += Math.min(80, now - last) / 1000;
      last = now;
      const t = elapsed.current;
      context.clearRect(0, 0, 1536, 1024);
      if (scene?.water) lake(context, scene.water, scene.span, t);
      if (art === 'libro') {
        river(context, t);
        falls(context, t);
      }
      if (art === 'lechuza') {
        rings(context, 120, 665, 128, t);
        rings(context, 1418, 665, 125, t + .42);
      }
      if (art === 'salto') {
        wind(context, t);
        rings(context, 770, 901, 380, t);
      }
      if (art === 'encuentro') drop(context, t);
      if (scene?.moon || !scene) sky(context, scene?.moon, t);
      for (let i = 0; i < 19; i++) {
        const x = (i * 217 + t * 6) % 1500;
        const y = 24 + (i * 33.7 % 152) + 16 * Math.cos(t * .64 + i);
        if (i % 3 === 0 && x < 200) continue;
        context.globalAlpha = (.38 + .34 * Math.sin(t * 1.28 + i * .63)) * Math.min(1, x / 110, (1500 - x) / 110);
        context.fillStyle = '#fff';
        context.beginPath();
        context.arc(x, y, 1.4 + (i % 3) * .48, 0, 2 * Math.PI);
        context.fill();
      }
      if (wakes.length) wake(context, wakes, t);
    }
    id = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(id);
      observer?.disconnect();
      target?.removeEventListener('pointermove', trail);
    };
  }, [art, motion]);
  return motion === 'reduced' ? null : <canvas data-html2canvas-ignore="true" className="living-ink" ref={ref} aria-hidden="true" />;
}
