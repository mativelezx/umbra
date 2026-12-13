import { z } from 'zod';
import { createEdgeClient } from '@/lib/supabase/edge';
import { contextForOwner } from '@/lib/profile/context';
import { reviewSchema } from '@/lib/profile/reflection';

export const runtime = 'edge';

const Input = z.object({
  profileId: z.string().uuid(),
  updatedAt: z.string().datetime({ offset: true }),
  review: reviewSchema,
}).strict();

/** Only the judgement can change. The client cannot replace an idea,
 * inject new sources, or authorize a different profile. */
export async function POST(req: Request) {
  const session = new Response();
  const reply = (data: object, status = 200) => Response.json(data, { status, headers: session.headers });
  const invalid = (status: number, error: string) => reply({ ok: false, error }, status);
  const url = new URL(req.url);
  const origin = req.headers.get('origin');
  if (origin && origin !== `${url.protocol}//${req.headers.get('host') ?? url.host}`) return invalid(403, 'origin');
  if (!req.headers.get('content-type')?.includes('application/json')) return invalid(415, 'validation');
  if (Number(req.headers.get('content-length')) > 1024) return invalid(413, 'validation');
  let input;
  try {
    const text = await req.text();
    if (text.length > 1024) return invalid(413, 'validation');
    input = Input.parse(JSON.parse(text));
  } catch { return invalid(400, 'validation'); }

  const db = createEdgeClient(req, session);
  const { data: { user } } = await db.auth.getUser();
  if (!user) return invalid(401, 'session_expired');
  const consent = await db.from('consent_records').select('id').eq('user_id', user.id).limit(1).maybeSingle();
  if (consent.error) return invalid(503, 'consent_unavailable');
  if (!consent.data) return invalid(403, 'consent_required');
  const { data: row, error } = await db.from('psychological_profiles')
    .select('id, updated_at, analysis_raw, input_texts').eq('user_id', user.id)
    .eq('id', input.profileId).eq('version', 1).maybeSingle();
  if (error) return invalid(503, 'storage_unavailable');
  if (!row) return invalid(404, 'not_found');
  const context = contextForOwner(row);
  if (!context.reflection || input.updatedAt !== context.updatedAt) return invalid(409, 'profile_changed');
  if (context.reflection.review === input.review)
    return reply({ ok: true, data: { review: input.review, updatedAt: row.updated_at } });

  // Monotonic profile version also retires the cached reading and plan.
  const updatedAt = new Date(Math.max(Date.now(), Date.parse(row.updated_at) + 1)).toISOString();
  const reflection = { ...context.reflection, review: input.review };
  const saved = await db.from('psychological_profiles').update({
    analysis_raw: { ...row.analysis_raw, reflection }, updated_at: updatedAt,
  }).eq('user_id', user.id).eq('id', row.id).eq('version', 1)
    .eq('updated_at', row.updated_at).select('updated_at').maybeSingle();
  if (saved.error) return invalid(503, 'storage_unavailable');
  if (!saved.data) return invalid(409, 'profile_changed');
  return reply({ ok: true, data: { review: input.review, updatedAt: saved.data.updated_at } });
}
