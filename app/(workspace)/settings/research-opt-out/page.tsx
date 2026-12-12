'use client';

import { useEffect, useState } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { createClient } from '@/lib/supabase/client';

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
        const { data } = await supabase
          .from('profiles')
          .select('research_opt_in')
          .eq('id', user.id)
          .single();
        setOptIn(data?.research_opt_in ?? false);
      }
      setLoading(false);
    }
    load();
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
            ? 'Gracias por contribuir. Podés salir cuando quieras.'
            : `Listo, saliste de investigación.${
                json.data?.purged_records > 0
                  ? ` Borramos ${json.data.purged_records} registros previos.`
                  : ''
              }`,
        );
      } else {
        if (json.error === 'research_purge_failed' && json.research_opt_in === false) {
          setOptIn(false);
          setMessage('Saliste de investigación, pero no pudimos borrar las contribuciones anteriores. Podés reintentar su eliminación.');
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

  return (
    <>
      <div className="flex flex-col gap-8 max-w-2xl">
        <div>
          <h1 className="mt-2 font-heading font-semibold text-4xl not-italic text-text-1 md:text-5xl">
            Modo investigación
          </h1>
        </div>

        <Card>
          <h2 className="font-heading font-semibold text-2xl not-italic text-text-1">
            Contribución a la investigación
          </h2>
          <p className="mt-3 font-body text-sm text-text-2 leading-relaxed">
            Umbra es un proyecto de TFG con un componente académico abierto. Si
            elegís participar, tus textos y perfil generado se guardan
            seudonimizados (identificados por una clave criptográfica, no por tu
            nombre o email) en un dataset de investigación.
          </p>
          <p className="mt-3 font-body text-sm text-text-2 leading-relaxed">
            <strong className="text-text-1">Importante</strong>: seudonimización
            NO es anonimización irreversible. El responsable del tratamiento con
            acceso a la clave secreta podría técnicamente re-vincular los datos.
            En la práctica ese acceso es limitado. Podés retirarte en cualquier
            momento.
          </p>

          <div className="mt-6 flex flex-wrap gap-3 items-center justify-between rounded-md border border-violet-400/20 bg-umbra-shadow/30 p-4">
            <div>
              <div className="font-heading text-sm text-text-1">Estado actual</div>
              <div
                className={`mt-1 font-body text-xs ${
                  optIn ? 'text-accent-emerald' : 'text-text-3'
                }`}
              >
                {optIn ? 'Participando' : 'No participando'}
              </div>
            </div>
            <Button
              onClick={() => savePreference(!optIn)}
              disabled={loading || saving}
              loading={saving}
              variant={optIn ? 'ghost' : 'primary'}
            >
              {optIn ? 'Salir de investigación' : 'Entrar en investigación'}
            </Button>
          </div>

          {!loading && !optIn && (
            <Button className="mt-4" variant="ghost" disabled={saving} onClick={() => savePreference(false)}>
              Eliminar contribuciones anteriores
            </Button>
          )}

          {message && (
            <p role="status" className="mt-4 font-body text-sm text-text-2">{message}</p>
          )}
        </Card>
      </div>
    </>
  );
}
