import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
const auth=vi.hoisted(()=>({signInWithPassword:vi.fn(),getUser:vi.fn(),resetPasswordForEmail:vi.fn(),updateUser:vi.fn()}));
vi.mock('@/lib/supabase/client',()=>({createClient:()=>({auth})}));
vi.mock('@/components/layout/AccessPrelude',()=>({AccessPrelude:()=>null}));
vi.mock('@/components/layout/Brand',()=>({Brand:()=> <span>umbra</span>}));
vi.mock('next/navigation',()=>({useRouter:()=>({push:vi.fn(),refresh:vi.fn()}),useSearchParams:()=>new URLSearchParams()}));
import LoginPage from '@/app/(auth)/login/page';
import { PasswordRecoveryForm } from './PasswordRecoveryForm';
beforeEach(()=>{vi.clearAllMocks();auth.getUser.mockResolvedValue({data:{user:{id:'synthetic'}}});auth.resetPasswordForEmail.mockResolvedValue({error:null});auth.updateUser.mockResolvedValue({error:null});});
it('requests a recovery link, or enters with a short name, and does not reveal whether the account exists',async()=>{
  // Without an at sign the name goes to the server. With one, nothing changes.
  const send=vi.fn().mockResolvedValue(Response.json({ok:false,error:'invalid_credentials'},{status:401}));
  vi.stubGlobal('fetch',send);auth.signInWithPassword.mockResolvedValue({error:{code:'invalid_credentials'}});
  const login=render(<LoginPage/>);const who=screen.getByLabelText<HTMLInputElement>('Correo o usuario');
  const enter=(value:string)=>{fireEvent.change(who,{target:{value}});fireEvent.click(screen.getByRole('button',{name:'Entrar'}));};
  expect(who).toHaveAttribute('autocomplete','username');
  fireEvent.change(screen.getByLabelText('Contraseña'),{target:{value:'clave'}});
  enter('lucia');expect(await screen.findByRole('alert')).toHaveTextContent('no coinciden');
  expect(JSON.parse(send.mock.calls[0][1].body)).toEqual({name:'lucia',password:'clave'});expect(auth.signInWithPassword).not.toHaveBeenCalled();
  send.mockRejectedValue(new TypeError('Failed to fetch'));enter('lucia');
  await waitFor(()=>expect(screen.getByRole('alert')).toHaveTextContent('Revisá tu conexión'));
  enter('qa@example.com');await waitFor(()=>expect(screen.getByRole('alert')).toHaveTextContent('no coinciden'));
  expect(auth.signInWithPassword).toHaveBeenCalledWith({email:'qa@example.com',password:'clave'});expect(send).toHaveBeenCalledTimes(2);
  for(const [value,valid] of [['matías',true],['qa@example.com',true],[' qa@example.com ',true],['qa@',false],['@qa',false]] as const){
    fireEvent.change(who,{target:{value}});expect(who.checkValidity()).toBe(valid);
  }
  login.unmount();vi.unstubAllGlobals();

  const recoverFetch = vi.fn().mockResolvedValue(Response.json({ ok: true, sent: true }));
  vi.stubGlobal('fetch', recoverFetch);
  render(<PasswordRecoveryForm mode="request"/>);
  fireEvent.change(screen.getByLabelText('Email'),{target:{value:'qa@example.com'}});
  fireEvent.click(screen.getByRole('button',{name:'Mandarme el enlace'}));
  expect(await screen.findByRole('status')).toHaveTextContent('Si existe una cuenta');
  expect(recoverFetch).toHaveBeenCalledWith('/api/auth/recovery', expect.objectContaining({
    method: 'POST',
    body: JSON.stringify({ email: 'qa@example.com' }),
  }));
  vi.unstubAllGlobals();
});
it('explains an unavailable recovery provider without claiming a send',async()=>{
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
  render(<PasswordRecoveryForm mode="request"/>);
  fireEvent.change(screen.getByLabelText('Email'),{target:{value:'qa@example.com'}});fireEvent.click(screen.getByRole('button',{name:'Mandarme el enlace'}));
  expect(await screen.findByRole('alert')).toHaveTextContent('Revisá tu conexión');expect(screen.queryByRole('status')).toBeNull();
  vi.unstubAllGlobals();
});
it('blocks reset without a valid session and offers a new link',async()=>{
  auth.getUser.mockResolvedValue({data:{user:null}});render(<PasswordRecoveryForm mode="reset"/>);
  expect(await screen.findByRole('alert')).toHaveTextContent('El enlace no está activo');
  expect(screen.getByRole('button',{name:'Guardar nueva contraseña'})).toBeDisabled();expect(auth.updateUser).not.toHaveBeenCalled();
});
it('rejects mismatching passwords without updating the account',async()=>{
  render(<PasswordRecoveryForm mode="reset"/>);await waitFor(()=>expect(screen.getByRole('button',{name:'Guardar nueva contraseña'})).toBeEnabled());
  fireEvent.change(screen.getByLabelText('Nueva contraseña'),{target:{value:'SyntheticPass123!'}});fireEvent.change(screen.getByLabelText('Repetir nueva contraseña'),{target:{value:'DifferentPass123!'}});
  fireEvent.click(screen.getByRole('button',{name:'Guardar nueva contraseña'}));expect(await screen.findByRole('alert')).toHaveTextContent('no coinciden');expect(auth.updateUser).not.toHaveBeenCalled();
});
it('updates a matching password and clears the inputs after success',async()=>{
  render(<PasswordRecoveryForm mode="reset"/>);await waitFor(()=>expect(screen.getByRole('button',{name:'Guardar nueva contraseña'})).toBeEnabled());
  for(const label of ['Nueva contraseña','Repetir nueva contraseña'])fireEvent.change(screen.getByLabelText(label),{target:{value:'SyntheticPass123!'}});
  fireEvent.click(screen.getByRole('button',{name:'Guardar nueva contraseña'}));expect(await screen.findByRole('status')).toHaveTextContent('quedó actualizada');expect(auth.updateUser).toHaveBeenCalledWith({password:'SyntheticPass123!'});expect(screen.queryByLabelText('Nueva contraseña')).toBeNull();
});
