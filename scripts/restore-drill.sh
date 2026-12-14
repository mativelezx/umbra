#!/usr/bin/env bash
# Never reads an environment connection string or a live database.
set -euo pipefail
umask 077
cd "$(dirname "$0")/.."
unset PGHOSTADDR PGSERVICE PGSERVICEFILE PGDATABASE PGOPTIONS PGPASSFILE
PGHOST=$(mktemp -d /tmp/umbra-restore.XXXXXXXX)
export PGHOST PGPORT=55441 PGUSER=postgres
trap 'pg_ctl -D "$PGHOST/data" -m fast -w stop >/dev/null 2>&1 || true; if [[ "$PGHOST" == /tmp/umbra-restore.???????? ]]; then rm -rf -- "$PGHOST"; fi' EXIT
initdb -D "$PGHOST/data" -U postgres -A trust --no-locale -E UTF8 >/dev/null
pg_ctl -D "$PGHOST/data" -l "$PGHOST/log" -o "-h '' -k $PGHOST -p $PGPORT" -w start >/dev/null
createdb source_demo
createdb restored_demo
psql -Xq -v ON_ERROR_STOP=1 -d source_demo <<'SQL'
CREATE ROLE authenticated;
CREATE ROLE service_role;
CREATE ROLE anon;
CREATE SCHEMA auth;
CREATE TABLE auth.users(id uuid PRIMARY KEY, email text, raw_user_meta_data jsonb);
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT current_setting('request.jwt.claim.sub',true)::uuid $$;
GRANT USAGE ON SCHEMA auth TO authenticated;
SQL
for m in supabase/migrations/{001*,002*,003*,004*,005*,202605*,202609*}.sql; do
  psql -Xq -v ON_ERROR_STOP=1 -d source_demo -f "$m"
done
psql -Xq -v ON_ERROR_STOP=1 -d source_demo <<'SQL'
INSERT INTO auth.users VALUES ('00000000-0000-4000-8000-000000000001','test1@example.invalid','{}'),('00000000-0000-4000-8000-000000000002','test2@example.invalid','{}');
INSERT INTO public.psychological_profiles(user_id,analysis_raw) SELECT id,'{"selfReport":{"answers":[2,4]},"ml":{"modelVersion":"ridge_v1"}}'::jsonb FROM public.profiles;
INSERT INTO public.development_plans(user_id,profile_id,areas) SELECT user_id,id,'[{"completed":true}]'::jsonb FROM public.psychological_profiles;
GRANT SELECT ON public.profiles, public.psychological_profiles, public.development_plans TO authenticated;
SQL
pg_dump -Fc -f "$PGHOST/copy.dump" source_demo
shasum -a 256 "$PGHOST/copy.dump" | cut -d' ' -f1
pg_restore -e -1 -d restored_demo "$PGHOST/copy.dump"
psql -Xq -v ON_ERROR_STOP=1 -d restored_demo <<'SQL'
DO $$ BEGIN
 IF (SELECT count(*) FROM public.profiles p JOIN public.psychological_profiles r ON p.id=r.user_id JOIN public.development_plans a ON r.id=a.profile_id WHERE a.areas->0->>'completed'='true' AND r.analysis_raw->'ml'->>'modelVersion'='ridge_v1') <> 2 THEN RAISE EXCEPTION 'Incomplete restore'; END IF;
END $$;
SET ROLE authenticated;
DO $$
DECLARE
  actor uuid;
BEGIN
  FOREACH actor IN ARRAY ARRAY[
    '00000000-0000-4000-8000-000000000001'::uuid,
    '00000000-0000-4000-8000-000000000002'::uuid
  ] LOOP
    PERFORM set_config('request.jwt.claim.sub', actor::text, true);
    IF auth.uid() IS DISTINCT FROM actor
      OR (SELECT count(*) FROM public.profiles) <> 1
      OR (SELECT count(*) FROM public.psychological_profiles) <> 1
      OR (SELECT count(*) FROM public.development_plans) <> 1
      OR NOT EXISTS (
        SELECT 1
        FROM public.profiles p
        JOIN public.psychological_profiles r ON r.user_id = p.id
        JOIN public.development_plans a ON a.profile_id = r.id AND a.user_id = p.id
        WHERE p.id = actor AND a.areas->0->>'completed' = 'true'
          AND r.analysis_raw->'ml'->>'modelVersion' = 'ridge_v1'
      )
    THEN RAISE EXCEPTION 'Incomplete or cross-account restore'; END IF;
  END LOOP;
END $$;
SQL
echo 'PASS restore PostgreSQL, 2 synthetic accounts, profile/plan joins, ML metadata, RLS in both directions. Stub Auth. No production data, cron, storage or provider recovery.'
