import { redirect } from 'next/navigation';
import { isDemoMode } from '@/lib/demo/seed';
import { ChatShell } from '@/components/chat/ChatShell';
import { ownerChatProfile } from '@/lib/profile/owner-chat';

export const dynamic = 'force-dynamic';

export default async function ChatPage() {
  if (isDemoMode()) redirect('/interior#chat');
  const profile = await ownerChatProfile();
  return <ChatShell profile={profile} />;
}
