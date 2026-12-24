'use client';

import { useEffect, useState } from 'react';
import { AccountPage } from '@/components/account/AccountOptions';
import { Button } from '@/components/ui/Button';
import { createClient } from '@/lib/supabase/client';
import styles from '@/components/account/Account.module.css';

export default function SettingsResearchPage() {
  const [optIn, setOptIn] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const { data, error } = await supabase
          .from('profiles')
          .select('research_opt_in')
          .eq('id', user.id)
          .single();
        if (error || !data) throw new Error('preference_unavailable');
        setOptIn(data.research_opt_in ?? false);
      }
      setLoading(false);
    }
    // Without the saved choice the page must not claim one: keep it disabled.
    load().catch(() => setMessage('No pudimos leer tu elección. Sigue guardada. Recargá la página para verla.'));
  }, []);

  async function savePreference(newValue: boolean) {
    setSaving(true);
    setMessage(null);

    try {
      const res = await fetch('/api/account/research-opt-out', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          research_opt_in: newValue,
          // Cuando alguien sale, purgamos su contribución existente.
          purge_existing: !newValue,
        }),
      });
      const json = await res.json();
      if (res.ok && json.ok) {
        setOptIn(newValue);
        setMessage(
          newValue
            ? 'Gracias. Desde ahora participás. Podés dejar de hacerlo cuando quieras.'
            : `Listo, ya no participás.${
                json.data?.purged_records > 0
                  ? ` Borramos lo que habías aportado (${json.data.purged_records} ${json.data.purged_records === 1 ? 'registro' : 'registros'}).`
                  : ''
              }`,
        );
      } else {
        if (json.error === 'research_purge_failed' && json.research_opt_in === false) {
          setOptIn(false);
          setMessage('Ya no participás, pero no pudimos borrar lo que habías aportado. Probá borrarlo de nuevo.');
        } else {
          setMessage('No pudimos guardar el cambio. Probá de nuevo.');
        }
      }
    } catch {
      setMessage('No pudimos guardar el cambio. Probá de nuevo.');
    } finally {
      setSaving(false);
    }
  }

  return <AccountPage route="/settings/research-opt-out" history={optIn}>
    <p>Si participás, guardamos una copia de tus textos y de tu perfil para investigación académica. En lugar de tu nombre y tu email lleva un código.</p>
    <p><strong>Ese código no te vuelve anónimo.</strong> El responsable del proyecto tiene la clave para volver a relacionar la copia con tu cuenta. A esto se le llama seudonimizar.</p>
    <p>Podés dejar de participar cuando quieras. En ese momento también borramos lo que ya aportaste.</p>
    <p className={styles.state}>{loading ? (message ? 'No disponible' : 'Cargando…') : optIn ? 'Hoy participás.' : 'Hoy no participás.'}</p>
    <div className="acts">
      <Button onClick={() => savePreference(!optIn)} disabled={loading || saving} loading={saving} variant={optIn ? 'secondary' : 'primary'}>
        {optIn ? 'Dejar de participar' : 'Participar'}
      </Button>
      {!loading && !optIn && <Button variant="ghost" disabled={saving} onClick={() => savePreference(false)}>Borrar lo que aporté antes</Button>}
    </div>
    {message && <p role="status">{message}</p>}
  </AccountPage>;
}
