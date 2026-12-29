import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import DefensePage from '@/app/matiasvelez/page';
import { defenseInputs } from '@/lib/demo/defense-inputs';
import ConsentForm from '@/app/consent/ConsentForm';
import Onboarding from '@/app/onboarding/Onboarding';

const api = vi.hoisted(() => ({
  user: null as null | { id: string; email: string },
  consent: null as null | {id: string},
  error: null as null | string,
  table: vi.fn(), filter: vi.fn(),
}));
vi.mock('next/navigation', () => ({ redirect: (to:string) => { throw new Error('redirect '+to); } }));
vi.mock('@/lib/supabase/server', () => ({ createClient: async () => ({
  auth: {getUser: async()=>({data:{user:api.user}})},
  from:(table:string) => {
    api.table(table);
    return { select:()=>({eq:(column:string,value:string)=>{
      api.filter(column,value);
      return {limit:()=>({maybeSingle:async()=>({data:api.consent,error:api.error})})};
    }}) };
  },
}) }));
const live = 'umbra-presentacion-abcdefgh1234@test.local';
const rehearsal = 'umbra-ensayo-123456abcdef@test.local';
beforeEach(()=>{
  vi.stubEnv('UMBRA_DEFENSE_ACCOUNTS',JSON.stringify({live,rehearsal}));
  vi.stubEnv('NEXT_PUBLIC_DEMO_MODE','false');
  api.user=null; api.consent=null; api.error=null;
});
afterEach(()=>{vi.unstubAllEnvs();vi.clearAllMocks();});
it('requires sign in before making any consent query', async()=>{
  await expect(DefensePage()).rejects.toThrow('redirect /login?redirectedFrom=/matiasvelez');
  expect(api.table).not.toHaveBeenCalled();
});
it('never loads suggestions for an ordinary signed-in account', async()=>{
  api.user={id:'normal',email:'normal@example.com'};
  const page=await DefensePage();
  expect(page.props.presentation).toBeUndefined();
  expect(api.table).not.toHaveBeenCalled();
});
it.each([live,rehearsal])('checks consent and scopes the editable example to the authorized owner',async email=>{
  api.user={id:'owner',email};
  expect((await DefensePage()).type).toBe(ConsentForm);
  expect(api.table).toHaveBeenCalledWith('consent_records');
  expect(api.filter).toHaveBeenCalledWith('user_id','owner');
  api.consent={id:'consent'};
  const page=await DefensePage();
  expect(page.type).toBe(Onboarding);
  expect(page.props.presentation).toEqual({owner:'owner',inputs:defenseInputs()});
  api.error='unavailable';
  await expect(DefensePage()).rejects.toThrow(/consentimiento/);
});
