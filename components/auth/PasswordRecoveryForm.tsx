'use client';
import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { BOUNDARY, Room } from '@/components/layout/Room';
import { Button } from '@/components/ui/Button';
import { buttonClass } from '@/components/ui/button-class';
import { Input } from '@/components/ui/Input';
import { Notice } from '@/components/ui/Notice';

export function PasswordRecoveryForm({ mode }: {mode:'request'|'reset'}) {
  const [email,setEmail]=useState('');
  const [password,setPassword]=useState('');
  const [confirmation,setConfirmation]=useState('');
  const [loading,setLoading]=useState(false);
  const [ready,setReady]=useState(mode==='request');
  const [done,setDone]=useState(false);
  const [error,setError]=useState<string|null>(null);
  useEffect(()=>{
    if(mode!=='reset') return;
    let active=true;
    void createClient().auth.getUser().then(({data:{user}})=>{
      if(!active)return;
      setReady(Boolean(user));
      if(!user)setError('El enlace no está activo. Pedí uno nuevo para cambiar tu contraseña.');
    }).catch(()=>{if(active)setError('No pudimos comprobar el enlace. Volvé a solicitarlo.');});
    return()=>{active=false;};
  },[mode]);
  async function submit(event: FormEvent) {
    event.preventDefault(); setError(null);
    if(mode==='reset' && (password.length<8 || password!==confirmation)){
      setError(password.length<8?'Usá una contraseña de al menos 8 caracteres.':'Las contraseñas no coinciden.'); return;
    }
    setLoading(true);
    try {
      if (mode === 'request') {
        const res = await fetch('/api/auth/recovery', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim() }),
        });
        if (!res.ok) {
          setError('No pudimos enviar el enlace. Esperá un momento y volvé a intentar.');
          return;
        }
      } else {
        const db = createClient();
        const result = await db.auth.updateUser({ password });
        if (result.error) {
          setError('No pudimos actualizar la contraseña. Probá con otra o pedí un nuevo enlace.');
          return;
        }
      }
      setDone(true);setPassword('');setConfirmation('');
    } catch {setError('No pudimos conectarnos. Revisá tu conexión y volvé a intentar.');}
    finally {setLoading(false);}
  }
  const request = mode === 'request';
  return <Room figure="keeping" title={<>Cambia la clave. <b>Lo tuyo, no.</b></>} text="Tus respuestas y tu lectura quedan como estaban." note={BOUNDARY}>
    <h1>{request ? <>Recuperar <b>el acceso</b></> : <>Elegir una <b>contraseña nueva</b></>}</h1>
    <p>{request ? 'Te mandamos un enlace para que elijas otra contraseña.' : 'Que tenga 8 caracteres o más y que no la uses en otro lado.'}</p>
    {done ? <div className="crossroads">
      <Notice>{request ? 'Si existe una cuenta con ese email, vas a recibir un enlace. Revisá también la carpeta de spam.' : 'Tu contraseña quedó actualizada. Ya podés seguir usando Umbra.'}</Notice>
      <Link href={request ? '/login' : '/dashboard'} className={buttonClass()}>{request ? 'Volver a entrar' : 'Ir a Hoy'}</Link>
    </div> : <form onSubmit={submit}>
      {request
        ? <Input type="email" label="Email" required autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} />
        : <>
          <Input type="password" label="Nueva contraseña" required autoComplete="new-password" minLength={8} value={password} onChange={event => setPassword(event.target.value)} />
          <Input type="password" label="Repetir nueva contraseña" required autoComplete="new-password" minLength={8} value={confirmation} onChange={event => setConfirmation(event.target.value)} />
        </>}
      {error && <Notice error>{error}</Notice>}
      <Button type="submit" loading={loading} disabled={!ready}>{request ? 'Mandarme el enlace' : 'Guardar nueva contraseña'}</Button>
    </form>}
    <div className="crossroads">
      {!request && !ready && <Link href="/forgot-password" className="text-act">Pedir otro enlace</Link>}
      {!done && <Link href="/login" className="text-act">Volver a la pantalla de acceso</Link>}
    </div>
  </Room>;
}
