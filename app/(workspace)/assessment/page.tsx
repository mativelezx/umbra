import { redirect } from 'next/navigation';
import { AssessmentEntry } from '@/components/assessment/AssessmentEntry';
import { LonePage } from '@/components/layout/LonePage';
import { PageRoot } from '@/components/layout/PageRoot';
import { createClient } from '@/lib/supabase/server';
import { isDemoMode, DEMO_PROFILE_ID } from '@/lib/demo/seed';
import { extractSelfReport } from '@/lib/assessment/bfi2s';

export const metadata = { title: 'Cuestionario' };
export const dynamic = 'force-dynamic';
export default async function AssessmentPage() {
  if (isDemoMode()) return <PageRoot><AssessmentEntry profileId={DEMO_PROFILE_ID} existing={false} /></PageRoot>;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  const { data: consent, error: consentError } = await supabase.from('consent_records').select('id').eq('user_id', user.id).limit(1).maybeSingle();
  if (consentError || !consent) redirect('/consent');
  const { data: profile, error } = await supabase.from('psychological_profiles').select('id, analysis_raw').eq('user_id', user.id).eq('version', 1).maybeSingle();
  if (error) return <LonePage figure="lost" history={false}><h1>No pudimos <b>cargar tu perfil.</b></h1><p role="alert">Volvé a intentar en un momento.</p></LonePage>;
  if (!profile) redirect('/onboarding');
  return <PageRoot><AssessmentEntry key={user.id} profileId={profile.id} existing={!!extractSelfReport(profile.analysis_raw)} /></PageRoot>;
}
