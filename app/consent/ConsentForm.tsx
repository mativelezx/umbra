'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ChatCircle, DownloadSimple, Eye, FolderSimple } from '@phosphor-icons/react';
import { Button } from '@/components/ui/Button';
import { Notice } from '@/components/ui/Notice';
import { StepDetails } from '@/components/ui/StepDetails';
import { Tick } from '@/components/ui/Tick';
import { Room } from '@/components/layout/Room';
import { t } from '@/lib/i18n/dict';
import {
  CONSENT_VERSION_V2,
  CONSENT_LOCALE_V2,
  CONSENT_TEXT_V2_ES_AR,
} from '@/lib/consent/text-v2-es-AR';
import { computeConsentTextHash } from '@/lib/consent/text-v1-es-AR';
import { ExitPresentation } from '../matiasvelez/ExitPresentation';
import styles from './consent.module.css';

// A reading aid. What the person accepts is the complete text below it.
const BRIEF = [
  [FolderSimple, 'Se guarda', 'lo que escribís: tus respuestas, tu lectura, tus conversaciones y tus actividades.'],
  [ChatCircle, 'Lo lee una IA', 'de Anthropic para responderte. Puede equivocarse.'],
  [Eye, 'Lo puede ver', 'el responsable del proyecto, para mantenimiento y soporte.'],
  [DownloadSimple, 'Te lo podés llevar', 'o pedir que se borre tu cuenta, cuando quieras.'],
] as const;

export default function ConsentForm({ presentation = false }: { presentation?: boolean }) {
  const router = useRouter();
  const [accepted, setAccepted] = useState(false);
  const [researchOptIn, setResearchOptIn] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!accepted) return;
    setLoading(true);
    setError(null);

    // Compute SHA-256 of the verbatim consent text at submit time.
    // The text is imported from a versioned, immutable constant
    // (ADR-024) so the hash is stable across reloads.
    try {
      const consentTextHash = await computeConsentTextHash(CONSENT_TEXT_V2_ES_AR);

      const res = await fetch('/api/consent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          consentVersion: CONSENT_VERSION_V2,
          researchOptIn,
          consentTextHash,
          locale: CONSENT_LOCALE_V2,
        }),
      });

      if (!res.ok) {
        setError(res.status === 503
          ? 'El servicio de consentimiento no está disponible. Probá de nuevo más tarde.'
          : 'No pudimos guardar tu consentimiento. Probá de nuevo.');
        return;
      }
      if (presentation) { window.location.assign('/matiasvelez'); return; }
      router.push('/onboarding');
      router.refresh();
    } catch {
      setError('No pudimos guardar tu consentimiento. Probá de nuevo.');
    } finally {
      setLoading(false);
    }
  }

  return <Room figure="deciding" history={accepted} wide title={accepted ? <>Con tu sí, <b>empezamos.</b></> : <>Sin tu sí, <b>no empieza nada.</b></>}>
    <h1>Tus datos, <b>tus reglas</b></h1>
    <p>{t('consent.subtitle')}</p>
    <ul className={styles.brief}>{BRIEF.map(([Icon, lead, rest]) => <li key={lead}>
      <span aria-hidden="true"><Icon size={21} /></span><p><b>{lead}</b> {rest}</p>
    </li>)}</ul>
    <div className={styles.whole}><h2>El texto completo</h2><StepDetails step="consent" /></div>
    <div role="region" aria-label="Información sobre el consentimiento" tabIndex={0} className={styles.text}>
      <article>{CONSENT_TEXT_V2_ES_AR}</article>
    </div>
    <form onSubmit={onSubmit}>
      <Tick checked={accepted} onChange={e => setAccepted(e.target.checked)} required>{t('consent.accept_label')}</Tick>
      {presentation ? <p>Esta cuenta de demostración queda fuera de la investigación.</p> : <Tick checked={researchOptIn} onChange={e => setResearchOptIn(e.target.checked)}>{t('consent.research_label')}</Tick>}
      {error && <Notice error>{error}</Notice>}
      <Button type="submit" loading={loading} disabled={!accepted}>{t('consent.cta')}</Button>
    </form>
    <div className="crossroads">
      {presentation ? <ExitPresentation disabled={loading} /> : <Link href="/recorrido" prefetch={false} className="text-act">Prefiero probar sin guardar nada</Link>}
    </div>
  </Room>;
}
