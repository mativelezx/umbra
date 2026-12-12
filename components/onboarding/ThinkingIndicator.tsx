'use client';

import { PageTurn } from './PageTurn';

export function ThinkingIndicator() {
  return <div role="status" className="paper-wait">
    <PageTurn />
    <p>Preparando tu pregunta…</p>
  </div>;
}
