'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { createClient } from '@/lib/supabase/client';

export default function SettingsProfilePage() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(true);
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
        const { data } = await supabase
          .from('profiles')
          .select('full_name, email')
          .eq('id', user.id)
          .single();
        if (data) {
          setFullName(data.full_name ?? '');
          setEmail(data.email ?? user.email ?? '');
        }
      }
      setLoading(false);
    }
    load();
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

  return (
    <>
      <div className="flex flex-col gap-8 max-w-2xl">
        <div>
          <h1 className="mt-2 font-heading font-semibold text-4xl not-italic text-text-1 md:text-5xl">
            Tu perfil
          </h1>
        </div>

        <Card>
          {loading ? (
            <p className="font-body text-text-3">Cargando...</p>
          ) : (
            <form onSubmit={onSave} className="flex flex-col gap-5">
              <Input
                type="text"
                label="Nombre completo"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
              <Input type="email" label="Email" value={email} disabled />
              <p className="font-body text-sm text-text-4">
                Para cambiar tu email contactanos por email.
              </p>
              {error && (
                <div className="rounded-md border border-accent-rose/30 bg-accent-rose/10 px-4 py-3 font-body text-sm text-accent-rose">
                  {error}
                </div>
              )}
              {message && (
                <div className="rounded-md border border-accent-emerald/30 bg-accent-emerald/10 px-4 py-3 font-body text-sm text-accent-emerald">
                  {message}
                </div>
              )}
              <Button type="submit" loading={saving}>
                Guardar cambios
              </Button>
            </form>
          )}
        </Card>
      </div>
    </>
  );
}
