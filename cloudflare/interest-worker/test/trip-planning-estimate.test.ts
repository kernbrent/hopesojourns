import {afterEach,expect,it} from 'vitest';
import {ministryFixture} from './ministry-fixture';
import {handleTripAdminRequest,handleTripPublicRequest} from '../src/trip-platform';
import {normalizeEstimate} from '../src/trip-planning-estimate';
const fixtures:Awaited<ReturnType<typeof ministryFixture>>[]=[];
afterEach(()=>fixtures.splice(0).forEach(f=>f.sqlite.close()));
const estimate={name:'Sample journey',payers:2,leaders:1,target:10,sharePct:10,fee:200,feeMode:'fixed',priceMode:'suggested',fixedPrice:1500,contingency:10,leaderContingency:true,leaderDays:6,leaderDailyRate:200,overhead:0,airfare:534,food:0,lodging:300,transportation:0,excursions:100,visas:0,insurance:0,usGround:0,parking:0,donations:[{name:'Example partner',amount:300}]};
async function setup(){
 const f=await ministryFixture();fixtures.push(f);
 const call=(p:string,b?:unknown,method?:string)=>handleTripAdminRequest(f.request(p,b,method),f.env,p);
 const p1=await call('/admin/trips',{title:'Estimate only journey one',location:'Mexico',startDate:'2030-01-01',endDate:'2030-01-06'});expect(p1.status,await p1.clone().text()).toBe(201);
 const p2=await call('/admin/trips',{title:'Estimate only journey two',location:'Greece',startDate:'2030-02-01',endDate:'2030-02-06'});expect(p2.status,await p2.clone().text()).toBe(201);
 const a=(await p1.json() as {id:string}).id,b=(await p2.json() as {id:string}).id;
 const path=(id:string)=>'/admin/trips/'+id+'/estimate';
 const save=(id:string,revision=0,e:unknown=estimate)=>call(path(id),{schema:'hs-journey-estimate/v1',estimate:e,revision},'PUT');
 const read=async(id:string)=>await (await call(path(id))).json() as any;
 return {...f,a,b,path,save,read,call};
}
it('preserves each journey independently and allows only explicit revisions; never mutates trip accounting',async()=>{
 const f=await setup();
 const before=f.sqlite.prepare('SELECT * FROM trips WHERE id=?').get(f.a);
 const snapshot=(table:string)=>JSON.stringify(f.sqlite.prepare('SELECT * FROM '+table).all());
 const tables=['trip_cost_items','trip_charges','trip_payments','trip_cost_allocations','ledger_entries'];
 const baseline=tables.map(snapshot);
 expect(await f.read(f.a)).toMatchObject({revision:0,estimate:null,canEdit:true});
 expect((await f.save(f.a)).status).toBe(200);
 expect(await f.read(f.a)).toMatchObject({revision:1,estimate});
 expect(await f.read(f.b)).toMatchObject({revision:0,estimate:null});
 expect((await f.save(f.b,0,{...estimate,payers:10})).status).toBe(200);
 expect((await f.save(f.a,0)).status).toBe(409);
 expect((await f.save(f.a,1,{...estimate,payers:3})).status).toBe(200);
 expect((await f.save(f.a,1)).status).toBe(409);
 expect(await f.read(f.a)).toMatchObject({revision:2,estimate:{payers:3}});
 expect(await f.read(f.b)).toMatchObject({revision:1,estimate:{payers:10}});
 expect(f.sqlite.prepare('SELECT * FROM trips WHERE id=?').get(f.a)).toEqual(before);
 expect(tables.map(snapshot)).toEqual(baseline);
 expect(f.sqlite.prepare("SELECT count(*) n FROM audit_events WHERE entity_type='trip_planning_estimate'").get()?.n).toBe(3);
});
it('rejects invalid and oversized fields and strips unknown fields',async()=>{
 expect(normalizeEstimate({...estimate,unknown:'private'})).not.toHaveProperty('unknown');
 for(const invalid of [{...estimate,payers:-1},{...estimate,target:1.5},{...estimate,donations:[{name:'x',amount:'30'}]},{...estimate,feeMode:'unsupported'},{...estimate,leaderDailyRate:1e20},{...estimate,leaderContingency:1}]){
  expect(()=>normalizeEstimate(invalid)).toThrow();
 }
 const f=await setup();expect((await f.save(f.a,0,{...estimate,leaderContingency:'yes'})).status).toBe(422);
 expect(await f.read(f.a)).toMatchObject({revision:0,estimate:null});
});
it('requires trip access, edit and CSRF; does not expose an estimate through public routes',async()=>{
 const f=await setup();await f.save(f.a);
 const p=f.path(f.a);
 const unauth=await handleTripAdminRequest(new Request('https://test.hopesojourns.com/api/interest'+p),f.env,p);expect(unauth.status).toBe(401);
 const csrf=await handleTripAdminRequest(new Request('https://test.hopesojourns.com/api/interest'+p,{method:'PUT',headers:{cookie:'hs_admin_session='+f.token,'Content-Type':'application/json'},body:'{}'}),f.env,p);expect(csrf.status).toBe(403);
 f.sqlite.exec(`INSERT INTO mmt_users(id,username,first_name,last_name,email,phone,country,is_admin,permissions_json,status,must_change_password,registered_at,updated_at) VALUES('estimate-reader','estimate-reader','Read','Only','estimate-reader@example.test','','US',0,'{"trips":"read"}','active',0,'2026','2026'); UPDATE admin_sessions SET user_id='estimate-reader'`);
 expect(await f.read(f.a)).toMatchObject({revision:1,canEdit:false});expect((await f.save(f.a,1)).status).toBe(403);
 f.sqlite.exec(`UPDATE mmt_users SET permissions_json='{"contacts":"read"}' WHERE id='estimate-reader'`);expect((await f.call(p)).status).toBe(403);
 const publicPath='/public/trips/estimate-test/estimate';
 expect((await handleTripPublicRequest(new Request('https://test.hopesojourns.com/api/interest'+publicPath),f.env,publicPath)).status).toBe(404);
});
