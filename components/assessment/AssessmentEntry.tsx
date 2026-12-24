'use client';
import { useRouter } from 'next/navigation';
import { Room } from '@/components/layout/Room';
import { SelfReportForm } from './SelfReportForm';
import { useAuth } from '@/lib/providers/auth-context';
export function AssessmentEntry({ profileId, existing }: { profileId: string; existing: boolean }) {
  const router = useRouter();
  const { user, loading } = useAuth();
  const demo = process.env.NEXT_PUBLIC_DEMO_MODE === 'true';
  if (!demo && (loading || !user)) return <Room figure="entering" history={false} title={<>Un momento, <b>ya entramos.</b></>}>
    <p role="status">{loading ? 'Verificando tu sesión…' : 'Entrá a tu cuenta para responder.'}</p>
  </Room>;
  return <SelfReportForm key={demo ? 'demo' : user?.id} profileId={profileId} existing={existing} onContinue={() => { router.push('/dashboard/perfil'); router.refresh(); }} />;
}
