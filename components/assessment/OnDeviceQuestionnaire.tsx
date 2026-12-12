'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { SelfReportForm } from './SelfReportForm';

export function OnDeviceQuestionnaire() {
  const [attempt, setAttempt] = useState(0);
  const router = useRouter();
  useEffect(() => {
    // Browsers can restore a whole page from memory, including its form controls.
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted) setAttempt(value => value + 1);
    };
    window.addEventListener('pageshow', restore);
    return () => window.removeEventListener('pageshow', restore);
  }, []);
  return <main className="questionnaire-page" data-local-questionnaire="">
    <SelfReportForm key={attempt} localOnly onContinue={() => {
      setAttempt(value => value + 1);
      router.replace('/');
    }} />
  </main>;
}
