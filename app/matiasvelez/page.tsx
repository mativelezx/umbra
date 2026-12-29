import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Room } from '@/components/layout/Room';
import { createClient } from '@/lib/supabase/server';
import { isDefenseAccount } from '@/lib/auth/defense-accounts';
import { defenseInputs } from '@/lib/demo/defense-inputs';
import ConsentForm from '../consent/ConsentForm';
import { ExitPresentation } from './ExitPresentation';
import Onboarding from '../onboarding/Onboarding';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Demostración', robots: { index: false, follow: false } };

export default async function DefensePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login?redirectedFrom=/matiasvelez');
  if (!isDefenseAccount(user.email) || process.env.NEXT_PUBLIC_DEMO_MODE === 'true') {
    return <Room figure="entering" history={false} title={<>Otra <b>cuenta.</b></>}>
      <h1>La demostración usa su propia cuenta</h1>
      <p>Para empezar la demostración, cerrá la sesión actual.</p>
      <Link className="act" href="/dashboard">Volver a mi cuenta</Link>
      <div className="crossroads"><ExitPresentation /></div>
    </Room>;
  }
  const { data, error } = await supabase.from('consent_records').select('id')
    .eq('user_id', user.id).limit(1).maybeSingle();
  if (error) throw new Error('No se pudo verificar el consentimiento.');
  if (!data) return <ConsentForm presentation />;
  return <Onboarding presentation={{ owner: user.id, inputs: defenseInputs() }} />;
}
