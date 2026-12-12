/** A moon above a pair of pages. The negative space is part of the symbol. */
export function BrandMark({ className = '' }: { className?: string }) {
  return (
    <svg className={`brand-mark ${className}`} width="28" height="28" viewBox="0 0 48 48" fill="currentColor" aria-hidden="true" focusable="false">
      <path className="brand-moon" d="M3 22A21 21 0 0 1 45 22Z" />
      <path className="brand-pages" d="M3 26C10 26 19.8 27 22.5 33V45Q18.7 39 3 39ZM45 26C38 26 28.2 27 25.5 33V45Q29.3 39 45 39Z" />
    </svg>
  );
}
