import {AdminError,adminJson,createContact,type AdminEnv,readAdminJson} from './admin';
import {effectiveUser,hasPortal,type MmtIdentity} from './mmt-permissions';
import {documentMedia,limitedForm,MAX_DOCUMENT_BYTES} from './ministry-admin';

type GrantActor={raw:MmtIdentity;scope:string;allEdit:boolean;hsEdit:boolean;csmEdit:boolean};
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function grantPeoplePermission(a:GrantActor,write=false){
 if(a.raw.is_org_admin)return true;
 if(!hasPortal(a.raw,'hs'))return false;
 const u=effectiveUser(a.raw,'hs'),p=JSON.parse(u.permissions_json||'{}').contacts;
 return !!u.is_admin||p==='edit'||(!write&&p==='read');
}
export async function resolveGrantContact(env:AdminEnv,a:GrantActor,value:unknown){
 if(!grantPeoplePermission(a))throw new AdminError(403,'PEOPLE_ACCESS','Hope Sojourns People access is required to link a contact.');
 if(typeof value!=='string'||!uuid.test(value))throw new AdminError(422,'INVALID_PERSON','Choose a contact from People.');
 const row=await env.DB.prepare("SELECT id,first_name,last_name FROM people WHERE id=?").bind(value).first<{id:string;first_name:string;last_name:string}>();
 if(!row)throw new AdminError(404,'NOT_FOUND','Contact not found.');
 return {id:row.id,name:[row.first_name,row.last_name].filter(Boolean).join(' ')};
}
export async function grantPeople(request:Request,env:AdminEnv,a:GrantActor){
 if(!grantPeoplePermission(a,request.method==='POST'))throw new AdminError(403,'PEOPLE_ACCESS','Hope Sojourns People access is required.');
 if(request.method==='GET'){
  const q=(new URL(request.url).searchParams.get('q')||'').trim();
  if(q.length<2||q.length>100)throw new AdminError(422,'QUERY_REQUIRED','Enter 2 to 100 characters to look up a contact.');
  const found=await env.DB.prepare(`SELECT id,first_name AS firstName,last_name AS lastName,email,organization FROM people
   WHERE instr(lower(first_name||' '||last_name||' '||COALESCE(email,'')||' '||COALESCE(organization,'')),lower(?))>0
   ORDER BY last_name_normalized,first_name_normalized,id LIMIT 20`).bind(q).all();
  return adminJson({people:found.results});
 }
 if(request.method==='POST'){
  const body=await readAdminJson(request.clone() as Request);
  const norm=(v:unknown)=>typeof v==='string'?v.trim().toLowerCase():'';
  const first=norm(body.firstName),last=norm(body.lastName),email=norm(body.email),phone=norm(body.phone).replace(/\D/g,'');
  if(!first||!last||(!email&&!phone))throw new AdminError(422,'CONTACT_FIELDS','Enter a first and last name, and an email or phone.');
  const dup=await env.DB.prepare(`SELECT id FROM people WHERE (?<>'' AND lower(COALESCE(email,''))=?) OR (?<>'' AND phone_normalized=?) OR (lower(trim(first_name))=? AND lower(trim(last_name))=?) LIMIT 1`).bind(email,email,phone,phone,first,last).first();
  if(dup)throw new AdminError(409,'CONTACT_EXISTS','A matching contact already exists. Find and link the existing contact instead.');
  const headers=new Headers(request.headers);headers.delete('content-length');
  return createContact(new Request(request.url,{method:'POST',headers,body:JSON.stringify({firstName:body.firstName,lastName:body.lastName,email:body.email,phone:body.phone,organization:body.organization})}),env);
 }
 throw new AdminError(405,'METHOD_NOT_ALLOWED','Not allowed.');
}
export async function grantDocuments(request:Request,env:AdminEnv,a:GrantActor,grantId:string,documentId?:string){
 if(!uuid.test(grantId)||documentId&&!uuid.test(documentId))throw new AdminError(404,'NOT_FOUND','Document not found.');
 const grant=await env.DB.prepare(`SELECT id,program FROM ministry_grants WHERE id=? AND (${a.scope})`).bind(grantId).first<{id:string;program:string}>();
 if(!grant)throw new AdminError(404,'NOT_FOUND','Grant not found.');
 if(request.method==='GET'){
  if(!documentId){
   const result=await env.DB.prepare('SELECT id,filename,file_size AS size,created_at AS createdAt FROM ministry_grant_documents WHERE grant_id=? ORDER BY created_at DESC,id').bind(grantId).all();
   return adminJson({documents:result.results,canUpload:a.allEdit||grant.program==='HS'&&a.hsEdit||grant.program==='CSM'&&a.csmEdit});
  }
  const row=await env.DB.prepare('SELECT object_key,filename FROM ministry_grant_documents WHERE grant_id=? AND id=?').bind(grantId,documentId).first<{object_key:string;filename:string}>();
  if(!row)throw new AdminError(404,'NOT_FOUND','Document not found.');
  const object=await env.RECEIPTS.get(row.object_key);if(!object)throw new AdminError(404,'NOT_FOUND','Document file not found.');
  return new Response(object.body,{headers:{'Content-Type':'application/octet-stream','Content-Disposition':`attachment; filename*=UTF-8''${encodeURIComponent(row.filename).replace(/['()*]/g,c=>'%'+c.charCodeAt(0).toString(16).toUpperCase())}`,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox",'Cross-Origin-Resource-Policy':'same-origin'}});
 }
 if(request.method!=='POST'||documentId)throw new AdminError(405,'METHOD_NOT_ALLOWED','Not allowed.');
 if(!a.allEdit&&!(grant.program==='HS'&&a.hsEdit||grant.program==='CSM'&&a.csmEdit))throw new AdminError(403,'ACCESS_DENIED','Grant edit access is required.');
 const form=await limitedForm(request),file=form.get('file');
 if(!(file instanceof File)||file.size<1||file.size>MAX_DOCUMENT_BYTES)throw new AdminError(422,'FILE_REQUIRED','Choose a document up to 10 MB.');
 const filename=file.name.replace(/[\\/\u0000-\u001f\u007f]/g,'_').trim().slice(0,180),bytes=new Uint8Array(await file.arrayBuffer());
 const media=documentMedia(filename,bytes);
 const id=crypto.randomUUID(),key='ministry-grant-private/'+grantId+'/'+id,now=new Date().toISOString();
 await env.RECEIPTS.put(key,bytes,{httpMetadata:{contentType:'application/octet-stream',cacheControl:'private, no-store'}});
 try{await env.DB.batch([
  env.DB.prepare('INSERT INTO ministry_finance_guards SELECT CASE WHEN COUNT(*)<50 THEN 1 ELSE 0 END FROM ministry_grant_documents WHERE grant_id=?').bind(grantId),
  env.DB.prepare('INSERT INTO ministry_grant_documents VALUES(?,?,?,?,?,?,?,?)').bind(id,grantId,key,filename,media,file.size,now,a.raw.id),
  env.DB.prepare('INSERT INTO ministry_finance_history VALUES(?,?,?,?,?,?)').bind(crypto.randomUUID(),'grant:'+grantId,'grant_document_uploaded',JSON.stringify({documentId:id}),a.raw.id,now),
  env.DB.prepare('DELETE FROM ministry_finance_guards')
 ]);}catch(error){await env.RECEIPTS.delete(key);if(error instanceof Error&&/CHECK constraint failed/.test(error.message))throw new AdminError(409,'DOCUMENT_LIMIT','This grant already has 50 documents.');throw error;}
 return adminJson({id,filename,size:file.size},201);
}
