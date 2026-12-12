import { z } from 'zod';
import { createEdgeClient, createEdgeServiceClient } from '@/lib/supabase/edge';
import { withErrorHandler } from '@/lib/api/with-error-handler';
import { ConsentRequiredError, SessionExpiredError } from '@/lib/errors';
import { reviewInput } from '@/lib/chat/review';
import { emptyWorkingProfile } from '@/lib/prompts/onboarding-conductor';
import { createSeededSession } from '@/lib/onboarding/session-store';

export const runtime = 'nodejs';
export const maxDuration = 120;
const SeedRequestSchema = z.object({ rawText: z.string().trim().min(300).max(14000) });

export const POST = withErrorHandler(async (req) => {
  const body = SeedRequestSchema.parse(await req.json());
  const response = new Response();
  const supabase = createEdgeClient(req, response);

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new SessionExpiredError();

  const { data: consent } = await supabase
    .from('consent_records')
    .select('id')
    .eq('user_id', user.id)
    .limit(1)
    .maybeSingle();
  if (!consent) throw new ConsentRequiredError();

  const service = createEdgeServiceClient();
  await reviewInput(service, user.id, { message: body.rawText });
  // Imported context is marked in session flags. Only the person's own
  // follow-up answers feed ML. Never parse third-party scores as answers.
  const session = await createSeededSession(
    service, user.id, emptyWorkingProfile(), body.rawText,
  );
  return { sessionId: session.sessionId, workingProfile: session.workingProfile, seeded: true };
});
