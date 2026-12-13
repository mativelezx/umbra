import { redirect } from 'next/navigation';
import { isDemoMode } from '@/lib/demo/seed';
import { createClient } from '@/lib/supabase/server';
import { ChatShell, type ChatShellProfile } from '@/components/chat/ChatShell';
import type { Archetype } from '@/types';
import { contextForOwner } from '@/lib/profile/context';

export const dynamic = 'force-dynamic';

export default async function ChatPage() {
  if (isDemoMode()) redirect('/interior#chat');
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  const [{ data: profileMeta }, { data: profileRow }] = await Promise.all([
    supabase.from('profiles').select('full_name').eq('id', user.id).single(),
    supabase
      .from('psychological_profiles')
      .select(
        'id, updated_at, input_texts, archetype, analysis_raw',
      )
      .eq('user_id', user.id)
      .eq('version', 1)
      .maybeSingle(),
  ]);

  let profile: ChatShellProfile | null = null;
  if (profileRow) {
    profile = {
      firstName: profileMeta?.full_name?.split(' ')[0] ?? null,
      context: contextForOwner(profileRow),
      archetype: (profileRow.archetype ?? 'sage') as Archetype,
    };
  }

  return <ChatShell profile={profile} />;
}
