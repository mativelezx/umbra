'use client';

import { useEffect, useState } from 'react';
import { Check } from '@phosphor-icons/react';

export type ReplyStep = 'reviewing' | 'writing' | 'checking' | 'rewriting';

const labels: Record<ReplyStep, string> = {
  reviewing: 'Revisando tu mensaje',
  writing: 'Escribiendo',
  checking: 'Comprobando las citas',
  rewriting: 'Escribiendo de nuevo',
};

/** Every step reflects an event of the request. There is no simulated
 * percentage: the provider does not report how much is left. */
export function ReplyProgress({ step, citations }: { step: ReplyStep; citations: boolean }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 20_000);
    return () => clearTimeout(timer);
  }, []);
  // A draft that fails the check is written once more: the same place in the row, with its own name.
  const [again, setAgain] = useState(false);
  useEffect(() => { if (step === 'rewriting') setAgain(true); }, [step]);
  const writing: ReplyStep = again || step === 'rewriting' ? 'rewriting' : 'writing';
  const steps: ReplyStep[] = citations ? ['reviewing', writing, 'checking'] : ['reviewing', 'writing'];
  const current = steps.indexOf(step);
  return <span className="reply-progress">
    <span role="status" className="sr-only">{labels[step]}…</span>
    <span aria-hidden="true" className="reply-steps">{steps.map((name, index) => <span key={name}
      data-state={index < current ? 'done' : index === current ? 'now' : 'next'}>
      <i>{index < current && <Check size={11} weight="bold" />}</i>{labels[name]}
    </span>)}</span>
    {slow && <small>Está tardando más de lo habitual. Podés esperar en esta pantalla.</small>}
  </span>;
}
