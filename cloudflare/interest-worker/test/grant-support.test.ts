import {it,expect} from 'vitest';
import {ministryFixture} from './ministry-fixture';
import worker from '../src/index';
async function fixture(){
 const f=await ministryFixture(),origin='http://localhost:4188';
 Object.assign(f.env,{ENVIRONMENT:'production',CONSOLIDATED_PORTAL:'enabled',ALLOWED_ORIGINS:origin,ADMIN_PASSWORD:'FixtureOnly!123',ADMIN_SESSION_SECRET:'synthetic-fixture-secret-over-thirty-characters'});
 const run=(path:string,b?:unknown,method?:string,csrf=true)=>{const req=f.request('/admin/ministry-finances/grants'+path,b,method);req.headers.set('Origin',origin);if(!csrf)req.headers.delete('x-csrf-token');return worker.fetch(req as any,f.env as any);};
 const grant=async(program='HS',name='Fixture grant')=>{
  const r=await run('',{program,name,funder:'Fixture funder',status:'draft',contact:'Legacy free-text contact',requestedCents:900000});
  expect(r.status).toBe(201);return (await r.json() as any).id as string;
 };
 return {...f,run,grant};
}
function file(name='form.pdf',contents='%PDF-1.7 fixture only'){
 const f=new FormData();f.set('file',new File([contents],name,{type:'application/octet-stream'}));return f;
}
it('adds and links canonical People without losing preexisting grant text or duplicating contacts',async()=>{
 const f=await fixture(),id=await f.grant(),person={firstName:'Fixture',lastName:'Contact',email:'synthetic@example.test'};
 const before=(await (await f.run('')).json() as any).grants[0];
 expect([before.contact,before.contact_person_id]).toEqual(['Legacy free-text contact',null]);
 const created=await f.run('/contacts',person);expect(created.status).toBe(201);
 const {personId}=await created.json() as any;
 expect(f.sqlite.prepare('SELECT COUNT(*) AS n FROM people WHERE id=?').get(personId)?.n).toBe(1);
 expect((await f.run('/contacts',{...person,email:'different@example.test'})).status).toBe(409);
 expect((await f.run('/contacts',{...person,lastName:'Other'})).status).toBe(409);
 const find=await (await f.run('/contacts?q='+encodeURIComponent('fixture contact'))).json() as any;
 expect(find.people.map((p:any)=>p.id)).toEqual([personId]);
 const payload={program:'HS',name:'Fixture grant',funder:'Fixture funder',status:'draft',requestedCents:900000,revision:before.revision,contactPersonId:personId,contact:'Do not trust me'};
 expect((await f.run('/'+id,payload,'PUT')).status).toBe(200);
 const after=(await (await f.run('')).json() as any).grants[0];
 expect([after.contact,after.contact_person_id]).toEqual(['Fixture Contact',personId]);
});
it('keeps grant files isolated by both grant identifier and Finance scope, forcing download',async()=>{
 const f=await fixture(),h=await f.grant(),c=await f.grant('CSM','Other scoped grant');
 expect((await f.run('/'+h+'/documents',file('active.svg','<svg>'),undefined)).status).toBe(422);
 expect((await f.run('/'+h+'/documents',file('fake.pdf','<html>'))).status).toBe(422);
 const tooBig=new FormData();tooBig.set('file',new File([new Uint8Array(11*1024*1024)],'oversize.pdf'));
 expect((await f.run('/'+h+'/documents',tooBig)).status).toBe(413);
 expect((await f.run('/'+h+'/documents',file(),undefined,false)).status).toBe(403);
 const post=await f.run('/'+h+'/documents',file());expect(post.status).toBe(201);
 const {id}=await post.json() as any; expect(f.files.size).toBe(1);
 const list=await (await f.run('/'+h+'/documents')).json() as any;
 expect(list.documents.map((d:any)=>[d.id,d.filename])).toEqual([[id,'form.pdf']]);
 const get=await f.run('/'+h+'/documents/'+id);expect(get.status).toBe(200);
 expect(get.headers.get('content-disposition')).toContain('attachment');
 expect(get.headers.get('x-content-type-options')).toBe('nosniff');
 expect(await get.text()).toContain('fixture only');
 expect((await f.run('/'+c+'/documents/'+id)).status).toBe(404);
 const smuggled=await worker.fetch(new Request('http://localhost:4188/api/interest/admin/ministry-finances/grants/'+h+'/documents/'+id) as any,f.env as any);
 expect(smuggled.status).toBe(401);
 const columns=f.sqlite.prepare('PRAGMA table_info(mmt_users)').all().map(c=>String(c.name));
 const values=columns.map(c=>c==='id'?"'reviewer'":c==='username'?"'reviewer'":c==='email'?"'reviewer@example.test'":['is_admin','is_org_admin','csm_access','csm_is_admin'].includes(c)?'0':c==='permissions_json'?"'{\"finances\":\"read\"}'":c);
 f.sqlite.exec(`INSERT INTO mmt_users(${columns.join(',')}) SELECT ${values.join(',')} FROM mmt_users WHERE id='primary'; UPDATE admin_sessions SET user_id='reviewer'`);
 expect((await f.run('/'+h+'/documents/'+id)).status).toBe(200);
 expect((await f.run('/'+c+'/documents')).status).toBe(404);
 expect((await f.run('/'+h+'/documents',file('another.pdf'))).status).toBe(403);
 expect((await f.run('/contacts?q=fixture')).status).toBe(403);
});
