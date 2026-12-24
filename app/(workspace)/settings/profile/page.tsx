'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Notice } from '@/components/ui/Notice';
import { AccountPage } from '@/components/account/AccountOptions';
import { createClient } from '@/lib/supabase/client';

export default function SettingsProfilePage() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const { data, error: failure } = await supabase
          .from('profiles')
          .select('full_name, email')
          .eq('id', user.id)
          .single();
        if (failure || !data) throw new Error('profile_unavailable');
        setFullName(data.full_name ?? '');
        setEmail(data.email ?? user.email ?? '');
      }
    }
    // Saving over a name that never loaded would erase it: ask to reload.
    load().catch(() => setUnavailable(true)).finally(() => setLoading(false));
  }, []);

  async function onSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setMessage(null);

    try {
      const res = await fetch('/api/account/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ full_name: fullName }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError('No pudimos guardar. Probá de nuevo.');
      } else {
        setMessage('Listo, tu nombre quedó actualizado.');
      }
    } catch {
      setError('No pudimos guardar. Probá de nuevo.');
    } finally {
      setSaving(false);
    }
  }

  return <AccountPage route="/settings/profile">
    <p>Así te llama Umbra en la app y en tu informe.</p>
    {loading ? <p role="status">Cargando…</p>
      : unavailable ? <div className="acts"><Notice error>No pudimos leer tus datos. Siguen guardados. Recargá la página para verlos.</Notice></div>
      : <form onSubmit={onSave}>
        <Input type="text" label="Tu nombre" value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" />
        <Input type="email" label="Email" value={email} disabled hint="Con este entrás. No se puede cambiar desde acá." />
        {error && <Notice error>{error}</Notice>}
        {message && <Notice>{message}</Notice>}
        <Button type="submit" loading={saving}>Guardar cambios</Button>
      </form>}
  </AccountPage>;
}
