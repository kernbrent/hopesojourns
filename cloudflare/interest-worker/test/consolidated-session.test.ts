import {describe,it,expect} from 'vitest';
import worker from '../src/index';
import {ministryFixture} from './ministry-fixture';
import {consolidationEnabled} from '../src/portal-features';
describe('consolidated session navigation',()=>{
 it.each(['test','production'])('exposes enabled navigation in the authenticated %s session',async environment=>{
  const f=await ministryFixture();Object.assign(f.env,{ADMIN_PASSWORD:'SyntheticTestOnly!123',ADMIN_SESSION_SECRET:'synthetic-test-secret-over-thirty-two-characters',ENVIRONMENT:environment,CONSOLIDATED_PORTAL:'enabled'});
  const response=await worker.fetch(f.request('/admin/session') as any,f.env as any);
  expect(response.status).toBe(200);const session=await response.json() as any;
  expect(session.user.consolidated_portal).toBe(true);
  expect(session.user.consolidated_portal).toBe(consolidationEnabled(f.env));
 });
 it('keeps disabled features and existing CSM membership boundaries intact',async()=>{
  const f=await ministryFixture();Object.assign(f.env,{ADMIN_PASSWORD:'SyntheticTestOnly!123',ADMIN_SESSION_SECRET:'synthetic-test-secret-over-thirty-two-characters',ENVIRONMENT:'production',CONSOLIDATED_PORTAL:'disabled'});
  let response=await worker.fetch(f.request('/admin/session') as any,f.env as any);
  expect((await response.json() as any).user.consolidated_portal).toBe(false);
  Object.assign(f.env,{CONSOLIDATED_PORTAL:'enabled'});f.sqlite.exec("UPDATE mmt_users SET csm_access=0,csm_is_admin=0 WHERE id='primary'");
  response=await worker.fetch(f.request('/admin/session') as any,f.env as any);const session=await response.json() as any;
  expect(session.user.consolidated_portal).toBe(true);expect(session.user.memberships.csm.enabled).toBe(false);
 });
});
