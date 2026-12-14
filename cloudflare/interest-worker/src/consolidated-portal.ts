import {WorkerEntrypoint} from 'cloudflare:workers';
import {AdminError,adminJson,authenticate,readAdminJson,type AdminEnv} from './admin';
import {actorContext,effectiveUser,hasPortal,permissions,type MmtIdentity} from './mmt-permissions';
import {publicUser} from './mmt-users';

export type ConsolidatedEnv=AdminEnv&{CONSOLIDATED_PORTAL?:string;CSM_CONSOLIDATED?:Fetcher};
export const consolidationEnabled=(env:ConsolidatedEnv)=>['test','production'].includes(env.ENVIRONMENT||'')&&env.CONSOLIDATED_PORTAL==='enabled';
// Existing HS tools keep their handlers and write to the original table. Reads
// use the HS ministry view so central CSM/partner entries cannot leak into HS.
export function hsFinanceDatabase(db:D1Database):D1Database {
 const unwrap=new WeakMap<object,D1PreparedStatement>();
 const reserved=new Set(['WHERE','LEFT','RIGHT','INNER','OUTER','CROSS','JOIN','ON','ORDER','GROUP','LIMIT','OFFSET','UNION','EXCEPT','INTERSECT','HAVING','RETURNING','SET']);
 return {prepare(sql:string){const scoped=sql.replace(/\b(FROM|JOIN)\s+ledger_entries\b/gi,(match,keyword:string,offset:number,text:string)=>{const alias=text.slice(offset+match.length).match(/^\s+(?:AS\s+)?([a-z_]\w*)/i)?.[1];return keyword+' hs_visible_ledger_entries'+(alias&&!reserved.has(alias.toUpperCase())?'':' AS ledger_entries');});let underlying=db.prepare(scoped);
  const statement={bind(...values:unknown[]){underlying=underlying.bind(...values);unwrap.set(statement,underlying);return statement;},first:(...args:unknown[])=>(underlying.first as Function)(...args),all:()=>underlying.all(),run:()=>underlying.run(),raw:()=>underlying.raw()};unwrap.set(statement,underlying);return statement;
 },batch:(statements:object[])=>db.batch(statements.map(s=>{const statement=unwrap.get(s);if(!statement)throw Error('Foreign statement in HS scope');return statement;}))} as unknown as D1Database;
}
export async function consolidatedIdentity(request:Request,env:ConsolidatedEnv):Promise<Response>{
 if(!consolidationEnabled(env))return adminJson({error:'Consolidated portal is not enabled.'},503);
 return actorContext.run({portal:'hs'},async()=>{
  try{
   const path=new URL(request.url).pathname;
   const body=path==='/authorize'?await readAdminJson(request):{};
   const method=path==='/authorize'?String(body.method):'GET';
   const session=await authenticate(new Request('https://identity.internal/api/interest/admin/session',{headers:request.headers}),env,!['GET','HEAD'].includes(method));
   const raw=await env.DB.prepare('SELECT * FROM mmt_users WHERE id=?').bind(session.user_id).first<MmtIdentity>();
   if(!raw||!hasPortal(raw,'csm')||raw.must_change_password)throw new AdminError(403,'ACCESS_DENIED','CSM access is required.');
   const csm=effectiveUser(raw,'csm'),p=JSON.parse(csm.permissions_json||'{}');
   if(path==='/authorize'){
    const target=String(body.path||''),section=/^\/(transactions|donors|distribution|paypal|personal-gifts)(\/|$)/.test(target)?'giving':/^\/(data|settings|attachments|artifacts|invoices|invoice-assets|invoice-profiles|records|trips|donation-splits)(\/|$)/.test(target)?'finances':null;
    if(!section||!csm.is_admin&&!(p[section]==='edit'||method==='GET'&&p[section]==='read'))throw new AdminError(403,'ACCESS_DENIED','Your CSM permissions do not allow this action.');
    return actorContext.run({portal:'csm'},()=>adminJson({id:session.id,user_id:raw.id,csrf_token:session.csrf_token,expires_at:session.expires_at,user:publicUser(raw,env)}));
   }
   if(path==='/admin/session')return actorContext.run({portal:'csm'},()=>adminJson({authenticated:true,csrfToken:session.csrf_token,expiresAt:session.expires_at,user:{...publicUser(raw,env),can_switch:false}}));
   if(path==='/personal-gift-contacts'){
    const hs=effectiveUser(raw,'hs'),hp=permissions(hs);
    if(!hasPortal(raw,'hs')||!hs.is_admin&&!['read','edit'].includes(hp.contacts||'')||!csm.is_admin&&!['read','edit'].includes(p.giving))throw new AdminError(403,'ACCESS_DENIED','CSM giving and HS contacts access are required.');
    const url=new URL(request.url),id=url.searchParams.get('id'),q=(url.searchParams.get('q')||'').trim(),field=url.searchParams.get('field')||'email';
    if(q.length>100||id&&id.length>64||!['email','name','phone'].includes(field))throw new AdminError(422,'INVALID_SEARCH','Choose a valid contact search.');
    if(!id&&q.length<2)return adminJson({contacts:[]});
    const phone=q.replace(/\D/g,'');
    if(!id&&field==='phone'&&(!/^[+()\d\s.-]+$/.test(q)||phone.length<2))throw new AdminError(422,'INVALID_SEARCH','Enter at least two phone digits.');
    const column=field==='name'?"first_name||' '||last_name":field==='phone'?"replace(replace(replace(replace(replace(replace(COALESCE(phone,''),'+',''),'(',''),')',''),'-',''),' ',''),'.','')":"COALESCE(email,'')";
    const result=await env.DB.prepare('SELECT id,first_name,last_name,email,phone FROM people WHERE '+(id?'id=?':`instr(lower(${column}),lower(?))>0`)+ ' ORDER BY last_name,first_name LIMIT 30').bind(id||(field==='phone'?phone:q)).all();
    return adminJson({contacts:result.results});
   }
   return adminJson({error:'Use the shared My profile page for account changes.'},404);
  }catch(error){if(error instanceof AdminError)return adminJson({error:error.message,code:error.code},error.status);throw error;}
 });
}
// Private service binding only. Public requests cannot select an authority portal.
export class ConsolidatedIdentity extends WorkerEntrypoint<ConsolidatedEnv>{async fetch(request:Request){return consolidatedIdentity(request,this.env);}}

export async function consolidatedCsmProxy(request:Request,env:ConsolidatedEnv,path:string):Promise<Response>{
 try{
  if(!consolidationEnabled(env)||!env.CSM_CONSOLIDATED)throw new AdminError(503,'CONSOLIDATION_DISABLED','The consolidated CSM service is unavailable.');
  const session=await authenticate(new Request(new URL('/api/interest/admin/session',request.url),{headers:request.headers}),env,!['GET','HEAD'].includes(request.method));
  const raw=await env.DB.prepare('SELECT * FROM mmt_users WHERE id=?').bind(session.user_id).first<MmtIdentity>();
  if(!raw||!hasPortal(raw,'csm')||raw.must_change_password)throw new AdminError(403,'ACCESS_DENIED','CSM access is required.');
  const suffix=path.slice('/admin/csm'.length);
  // Login, logout and account mutation are handled by the single HS authority.
  if(suffix!=='/session'&&!/^\/(transactions|donors|distribution|paypal|personal-gifts|settings|bank-transfers|data|attachments|artifacts|invoices|invoice-assets|invoice-profiles|records|trips|donation-splits)(\/|$)/.test(suffix))throw new AdminError(404,'NOT_FOUND','Use the shared account controls.');
  if(!['GET','HEAD'].includes(request.method)&&request.headers.get('origin')!==new URL(request.url).origin)throw new AdminError(403,'ORIGIN_REJECTED','Use the consolidated portal to save changes.');
  const url=new URL(request.url);url.hostname='csm-consolidated.internal';url.pathname='/api/admin'+suffix;
  const headers=new Headers(request.headers);headers.delete('authorization');headers.delete('host');
  headers.set('cookie',(headers.get('cookie')||'').split(';').map(c=>c.trim()).filter(c=>c.startsWith('hs_admin_session=')).map(c=>c.replace(/^hs_admin_session=/,'cs_admin_session=')).join('; '));
  const response=await env.CSM_CONSOLIDATED.fetch(new Request(url,{method:request.method,headers,...(['GET','HEAD'].includes(request.method)?{}:{body:request.body})}));
  const resultHeaders=new Headers(response.headers);resultHeaders.delete('set-cookie');resultHeaders.set('Cache-Control','no-store, private');
  return new Response(response.body,{status:response.status,headers:resultHeaders});
 }catch(error){if(error instanceof AdminError)return adminJson({error:error.message,code:error.code},error.status);throw error;}
}
