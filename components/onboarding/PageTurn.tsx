/** Decorative, finite paper motion. No fabricated percentage or provider state. */
export function PageTurn() {
  return <svg className="page-turn" viewBox="0 0 240 128" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
    <path d="M9 29v80q56-9 111 8 55-17 111-8V29" />
    <path d="M120 32Q78 7 17 18v81q56-8 103 14 47-22 103-14V18Q168 9 120 32v81" fill="var(--paper)" />
    {[0,1,2,3].map(row => <path key={row} d="M34 37q36-4 68 8M138 45q38-12 68-8" transform={`translate(0 ${row*13})`} opacity=".45"/>)}
    {[0,1,2].map(sheet => <path key={sheet} className="turning-sheet" fill="var(--paper)" d="M120 32Q169 1 219 15v80q-57-5-99 18Z" />)}
  </svg>;
}
