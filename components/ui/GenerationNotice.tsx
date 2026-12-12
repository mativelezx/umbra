'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';

// An optional, expiring service advisory for a verified provider incident.
// It never substitutes a model, changes review decisions or blocks a retry.
export function GenerationNotice({ children, offerQuestionnaire = false }: {
  children: ReactNode;
  offerQuestionnaire?: boolean;
}) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const until = Date.parse(process.env.NEXT_PUBLIC_GENERATION_NOTICE_UNTIL ?? '');
    if (!Number.isFinite(until)) return;
    const update = () => setVisible(Date.now() < until);
    update();
    window.addEventListener('focus', update);
    return () => window.removeEventListener('focus', update);
  }, []);
  if (!visible) return null;
  return <aside className="generation-notice" role="status">
    {children}
    {offerQuestionnaire && <> <Link href="/cuestionario" prefetch={false}>Probar el cuestionario sin cuenta</Link></>}
  </aside>;
}
