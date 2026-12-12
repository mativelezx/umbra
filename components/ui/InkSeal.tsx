import { useId } from 'react';

const subjects = {
  dawn: <>
    <path d="M4 25a20 20 0 0 1 40 0Z" fill="currentColor" />
    <path d="M4 30h40M8 35h32M14 40h20" />
  </>,
  peak: <>
    <path fill="currentColor" d="m0 33 14-17 5 6 9-14 20 28v15H0Z" />
    <path stroke="black" d="M27 10 24 22l6-3 3 4-2-9M13 19l-1 8 4-5" />
    <path d="m3 37 17-16" stroke="black" />
  </>,
  flight: <>
    <path fill="currentColor" d="M4 19q10-3 18 3 3-10 17-13-12 7-15 18Q18 19 4 19Zm16 14q6-2 11 2 2-7 11-9-8 4-10 12-5-5-12-5Z" />
  </>,
  leaf: <>
    <path d="M23 43Q24 32 22 26M22 30Q8 30 8 11q15 1 14 19ZM25 34Q23 14 39 9q0 20-14 25Z" fill="currentColor" />
    <path stroke="black" d="m23 32-10-13m11 18 10-19" strokeWidth="1.2" />
  </>,
  water: <>
    {[14,21,28,35].map(y => <path key={y} d={`M-2 ${y}q7-6 14 0t14 0t14 0t14 0`} />)}
  </>,
  moon: <path fill="currentColor" d="M27 6a18 18 0 1 0 15 23A15 15 0 0 1 27 6Z" />,
  stone: <>
    <ellipse cx="23" cy="34" rx="16" ry="4.3" fill="currentColor" />
    <ellipse cx="25" cy="23" rx="11" ry="3.4" fill="currentColor" />
    <circle cx="22" cy="12" r="4" fill="currentColor" />
  </>,
  seed: <>
    <path d="M14 39C8 23 20 13 34 7 38 22 34 34 14 39Z" fill="currentColor" />
    <path d="M10 44Q17 31 31 15" stroke="black" />
  </>,
};

export function InkSeal({ motif, size = 36 }: { motif: keyof typeof subjects; size?: number }) {
  const clip = useId();
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true" focusable="false" fill="none" className="ink-seal">
      <defs><clipPath id={clip}><circle cx="24" cy="24" r="22" /></clipPath></defs>
      <circle cx="24" cy="24" r="24" fill="#080808" />
      <g stroke="currentColor" color="#fff" strokeWidth="1.9" strokeLinejoin="round" clipPath={`url(#${clip})`}>{subjects[motif]}</g>
    </svg>
  );
}
