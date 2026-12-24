import type { NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/middleware';

export async function middleware(req: NextRequest) {
  return updateSession(req);
}

export const config = {
  matcher: [
    /*
     * Match all request paths except static assets, image optimization
     * and favicon. Auth logic decides what gets redirected. The defense and
     * the side panel are plain files that never read the session.
     */
    '/((?!_next/static|_next/image|favicon.ico|por-dentro|defensa|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
