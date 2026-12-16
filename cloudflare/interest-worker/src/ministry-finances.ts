import {grantDocuments,grantPeople,grantPeoplePermission,resolveGrantContact} from './grant-support';
import {AdminError,adminJson,authenticate,auditStatement,readAdminJson,type AdminEnv} from './admin';
import {effectiveUser,hasPortal,type MmtIdentity} from './mmt-permissions';
import {consolidationEnabled} from './consolidated-portal';

type Entry={entry_key:string;source_id:string;source_name:string;transaction_date:string;counterparty:string|null;person_id:string|null;note:string|null;method:string;gross_cents:number;fee_cents:number;net_cents:number;kind:string;program:string;restriction_note:string;revision:number;created_in:string;trip_id:string|null;source_type:string;protected_source:string|null;reference:string|null;charitable_amount:number};
const base='/admin/ministry-finances',kinds=['receipt','expense','disbursement','transfer','refund'];
function line(value:unknown,max=200,required=false){if(value===undefined||value===null)value='';if(typeof value!=='string'||value.length>max||/[\u0000-\u001f]/.test(value)||required&&!value.trim())throw new AdminError(422,'INVALID_FIELD','Complete the fields using valid text.');return value.trim();}
function cents(value:unknown,allowZero=false){if(typeof value!=='number'||!Number.isSafeInteger(value)||value<(allowZero?0:1)||value>1000000000)throw new AdminError(422,'INVALID_AMOUNT','Use a valid amount with at most two decimal places.');return value;}
function date(value:unknown){const s=line(value,10,true);if(!/^20\d{2}-\d{2}-\d{2}$/.test(s)||!Number.isFinite(Date.parse(s+'T12:00:00Z'))||new Date(s+'T12:00:00Z').toISOString().slice(0,10)!==s)throw new AdminError(422,'INVALID_DATE','Choose a valid date.');return s;}
function key(value:unknown){const s=line(value,180,true);if(!/^[a-z-]+:[A-Za-z0-9:_-]+$/.test(s))throw new AdminError(422,'INVALID_ENTRY','Choose an existing entry.');return s;}
async function access(request:Request,env:AdminEnv){
 if(!consolidationEnabled(env))throw new AdminError(404,'NOT_FOUND','Not found.');
 const write=!['GET','HEAD'].includes(request.method);
 if(write&&request.headers.get('origin')!==new URL(request.url).origin)throw new AdminError(403,'ORIGIN_REJECTED','Save changes from the portal.');
 const session=await authenticate(new Request(new URL('/api/interest/admin/session',request.url),{headers:request.headers}),env,write);
 const raw=await env.DB.prepare('SELECT * FROM mmt_users WHERE id=?').bind(session.user_id).first<MmtIdentity>();
 if(!raw||raw.must_change_password)throw new AdminError(403,'ACCESS_DENIED','Change your password first.');
 const permission=(portal:'hs'|'csm',edit=false)=>{const u=effectiveUser(raw,portal);return hasPortal(raw,portal)&&!!(u.is_admin||JSON.parse(u.permissions_json||'{}').finances==='edit'||!edit&&JSON.parse(u.permissions_json||'{}').finances==='read');};
 const all=!!raw.is_org_admin,allEdit=all,csm=permission('csm'),csmEdit=permission('csm',true),hs=permission('hs'),hsEdit=permission('hs',true);
 if(!all&&!hs&&!csm||write&&!allEdit&&!hsEdit&&!csmEdit)throw new AdminError(403,'ACCESS_DENIED','Finance access is required.');
 const codes=[...(hs?["'HS'"]:[]),...(csm?["'CSM'"]:[])];
 return {session,raw,all,allEdit,csm,csmEdit,hs,hsEdit,scope:all?'1=1':`program IN (${codes.join(',')})`};
}
type Access=Awaited<ReturnType<typeof access>>;
async function program(env:AdminEnv,value:unknown,a:Access){const code=line(value,60,true);const p=await env.DB.prepare('SELECT * FROM ministry_finance_programs WHERE code=? AND active=1').bind(code).first<{code:string;classification:string}>();if(!p||!a.allEdit&&!(code==='HS'&&a.hsEdit||code==='CSM'&&a.csmEdit))throw new AdminError(403,'ACCESS_DENIED','Choose a ministry you can manage.');return p;}
async function entry(env:AdminEnv,id:string,a:Access){const row=await env.DB.prepare(`SELECT * FROM ministry_finance_entries WHERE entry_key=? AND (${a.scope})`).bind(id).first<Entry>();if(!row)throw new AdminError(404,'NOT_FOUND','Entry not found.');return row;}
const history=(env:AdminEnv,id:string,action:string,body:unknown,actor:string)=>env.DB.prepare('INSERT INTO ministry_finance_history VALUES(?,?,?,?,?,?)').bind(crypto.randomUUID(),id,action,JSON.stringify(body),actor,new Date().toISOString());
function revisionGuard(env:AdminEnv,id:string,revision:number){return env.DB.prepare('INSERT INTO ministry_finance_guards(value) SELECT CASE WHEN COALESCE((SELECT revision FROM ministry_finance_assignments WHERE entry_key=?),0)=? THEN 1 ELSE 0 END').bind(id,revision);}
function partnerGuard(env:AdminEnv,program:string,change:number){return env.DB.prepare(`INSERT INTO ministry_finance_guards(value) SELECT CASE WHEN COALESCE(SUM(CASE WHEN kind='receipt' THEN net_cents WHEN kind IN ('disbursement','refund','expense') THEN -net_cents ELSE 0 END),0)+?>=0 THEN 1 ELSE 0 END FROM ministry_finance_entries WHERE program=?`).bind(change,program);}
function signed(row:Entry){return ['expense','disbursement','refund'].includes(row.kind)?-row.net_cents:row.net_cents;}
async function transaction(env:AdminEnv,statements:D1PreparedStatement[]){try{await env.DB.batch([...statements,env.DB.prepare('DELETE FROM ministry_finance_guards')]);}catch(error){if(error instanceof Error&&/CHECK constraint failed.*value|CHECK constraint failed.*ministry_finance_guards/i.test(error.message))throw new AdminError(409,'FINANCE_CHANGED','The record changed or there are not enough partner funds. Refresh and review the balance.');throw error;}}

function filters(request:Request,a:Access){const url=new URL(request.url),clauses=[a.scope],values:unknown[]=[];
 const program=url.searchParams.get('program'),kind=url.searchParams.get('kind'),search=(url.searchParams.get('search')||'').trim(),year=url.searchParams.get('year');
 if(program&&program!=='ALL'){clauses.push('program=?');values.push(program);}
 if(kind&&kind!=='ALL'){if(!kinds.includes(kind))throw new AdminError(422,'INVALID_FILTER','Choose a valid entry type.');clauses.push('kind=?');values.push(kind);}
 if(search){if(search.length>100)throw new AdminError(422,'INVALID_FILTER','Use a shorter search.');clauses.push("instr(lower(COALESCE(counterparty,'')||' '||COALESCE(note,'')||' '||COALESCE(reference,'')),lower(?))>0");values.push(search);}
 if(year){if(!/^20\d{2}$/.test(year))throw new AdminError(422,'INVALID_FILTER','Choose a valid year.');clauses.push('substr(transaction_date,1,4)=?');values.push(year);}
 return {where:clauses.join(' AND '),values};
}
async function list(request:Request,env:AdminEnv,a:Access){
 const f=filters(request,a),url=new URL(request.url),offset=Number(url.searchParams.get('offset')||0);if(!Number.isSafeInteger(offset)||offset<0||offset>1000000)throw new AdminError(422,'INVALID_FILTER','Choose a valid page.');
 const [rows,total,programs,summary,balances,bank]=await Promise.all([
  env.DB.prepare(`SELECT * FROM ministry_finance_entries WHERE ${f.where} ORDER BY transaction_date DESC,entry_key LIMIT 100 OFFSET ?`).bind(...f.values,offset).all<Entry>(),
  env.DB.prepare(`SELECT COUNT(*) AS count FROM ministry_finance_entries WHERE ${f.where}`).bind(...f.values).first<{count:number}>(),
  env.DB.prepare('SELECT * FROM ministry_finance_programs WHERE active=1'+(a.all?'':` AND code IN (${[...(a.hs?["'HS'"]:[]),...(a.csm?["'CSM'"]:[])].join(',')})`)+" ORDER BY CASE code WHEN 'CSM' THEN 0 WHEN 'HS' THEN 1 WHEN 'JBB' THEN 2 ELSE 3 END,name").all(),
  env.DB.prepare(`SELECT e.program,e.kind,p.classification,COUNT(*) AS count,SUM(e.gross_cents) AS gross_cents,SUM(e.fee_cents) AS fee_cents,SUM(e.net_cents) AS net_cents FROM ministry_finance_entries e JOIN ministry_finance_programs p ON p.code=e.program WHERE ${f.where} GROUP BY e.program,e.kind,p.classification`).bind(...f.values).all(),
  env.DB.prepare(`SELECT program,SUM(CASE WHEN kind='receipt' THEN net_cents WHEN kind IN ('disbursement','refund','expense') THEN -net_cents ELSE 0 END) AS held_cents FROM ministry_finance_entries WHERE ${a.scope} AND program IN (SELECT code FROM ministry_finance_programs WHERE classification='partner') GROUP BY program`).all(),
  a.all?env.DB.prepare("SELECT COUNT(*) AS count FROM ministry_bank_rows WHERE state='review'").first<{count:number}>():Promise.resolve(null)
 ]);
 return adminJson({entries:rows.results,total:total?.count||0,offset,programs:programs.results,summary:summary.results,partnerBalances:balances.results,bankReviewCount:bank?.count||0,canManageAll:a.allEdit,canEdit:a.allEdit||a.hsEdit||a.csmEdit,allMinistries:a.all,bankConnection:{connected:false,mode:'not_connected',message:'Capital One connection is not enabled. It will only be connected when Brent asks.'}});
}
async function create(request:Request,env:AdminEnv,a:Access,grant?:{id:string;body:Record<string,unknown>;program:string}){
 const b:Record<string,unknown>=grant?{...grant.body,kind:'receipt',program:grant.program,charitable:false}:await readAdminJson(request),id=line(b.id,36,true);if(!/^[a-f0-9-]{36}$/i.test(id))throw new AdminError(422,'INVALID_ENTRY','Reload the entry form.');
 const p=await program(env,b.program,a),kind=line(b.kind,30,true);if(!kinds.includes(kind)||kind==='disbursement'&&p.classification!=='partner')throw new AdminError(422,'INVALID_KIND','Choose a valid transaction type for this ministry.');
 if(p.classification==='partner'&&kind==='expense')throw new AdminError(422,'PARTNER_PAYOUT','Use Partner payout for funds sent onward.');
 const gross=cents(b.grossCents),fee=cents(b.feeCents??0,true);if(fee>=gross||kind!=='receipt'&&fee)throw new AdminError(422,'INVALID_FEE','For receipts, fees must be less than gross. Record outgoing fees as a separate expense.');
 const data={id,program:p.code,kind,date:date(b.date),name:line(b.name,180,true),method:line(b.method,60,true),reference:line(b.reference,160),note:line(b.note,2000),restrictionNote:line(b.restrictionNote,1000),gross,fee,personId:line(b.personId,64),charitable:b.charitable===true&&kind==='receipt'&&p.classification!=='partner'};
 if(data.personId){if(!a.raw.is_org_admin&&!a.raw.is_admin&&!['read','edit'].includes(JSON.parse(a.raw.permissions_json||'{}').contacts))throw new AdminError(403,'ACCESS_DENIED','Contact access is required to link a donor.');if(!await env.DB.prepare('SELECT id FROM people WHERE id=?').bind(data.personId).first())throw new AdminError(422,'INVALID_DONOR','Choose an existing donor.');}
 const existing=await env.DB.prepare("SELECT payload_json FROM ministry_finance_history WHERE entry_key=? AND action='created'").bind('hs:'+id).first<{payload_json:string}>();
 if(existing){if(grant&&!await env.DB.prepare('SELECT 1 FROM ministry_grant_receipts WHERE grant_id=? AND entry_key=?').bind(grant.id,'hs:'+id).first())throw new AdminError(409,'RETRY_CHANGED','Already recorded. Link the existing receipt instead.');if(existing.payload_json!==JSON.stringify(data))throw new AdminError(409,'RETRY_CHANGED','This save reference was already used for another entry.');return adminJson({id:'hs:'+id,duplicate:true});}
 const now=new Date().toISOString(),net=gross-fee,entryType=['expense','disbursement','refund'].includes(kind)?'expense':'income',statements:D1PreparedStatement[]=[];
 if(p.classification==='partner'&&entryType==='expense')statements.push(partnerGuard(env,p.code,-net));
 statements.push(env.DB.prepare('INSERT INTO ministry_finance_assignments(entry_key,program,kind,restriction_note,reason,revision,created_in,updated_at,actor) VALUES(?,?,?,?,?,1,?,?,?)').bind('hs:'+id,p.code,kind,data.restrictionNote,'Initial assignment','consolidated',now,a.raw.id));
 statements.push(env.DB.prepare(`INSERT INTO ledger_entries(id,source_type,import_key,content_fingerprint,transaction_date,entry_type,payment_type,budget_category,amount,name,person_id,note,currency,gross,fee,net,created_by_session_id,created_at,updated_at,transaction_purpose,charitable_amount,check_number,accounting_class)
 VALUES(?,'manual',?,?,?,?,?,'General',?,?,?,?,'USD',?,?,?,?,?,?,'other',?,?,?)`).bind(id,'consolidated:'+id,id,data.date,entryType,data.method,net/100,data.name,data.personId||null,data.note||null,gross/100,fee/100,net/100,a.session.id,now,now,data.charitable?gross/100:0,data.reference||null,kind==='transfer'?'internal_transfer':'operating'));
 statements.push(history(env,'hs:'+id,'created',data,a.raw.id));
 if(grant){
  if(b.originalReceipt!==true)throw new AdminError(422,'CHECK_PAYMENT','Confirm this is a received payment not yet recorded.');
  const ref=line(b.evidenceKey,160,true).toLowerCase();
  statements.push(env.DB.prepare('INSERT INTO ministry_grant_receipts VALUES(?,?,?,?,?)').bind(grant.id,'hs:'+id,gross,net,ref),history(env,'grant:'+grant.id,'receipt_recorded',{entryKey:'hs:'+id,creditCents:gross},a.raw.id));
 }
 try{await transaction(env,statements);}catch(e){if(grant&&e instanceof Error&&/grant award exceeded|grant receipt changed|UNIQUE constraint failed/.test(e.message))throw new AdminError(409,'CHECK_PAYMENT','Payment is already recorded, exceeds the award, or is no longer eligible.');throw e;}
 return adminJson({id:'hs:'+id},201);
}
async function assign(request:Request,env:AdminEnv,a:Access,id:string){
 const row=await entry(env,id,a),b=await readAdminJson(request),p=await program(env,b.program,a),reason=line(b.reason,1000,true),restriction=line(b.restrictionNote??row.restriction_note,1000);
 if(!a.allEdit&&!(row.program==='HS'&&a.hsEdit||row.program==='CSM'&&a.csmEdit))throw new AdminError(403,'ACCESS_DENIED','You can only edit your ministry’s entries.');
 if(b.revision!==row.revision)throw new AdminError(409,'STALE_EDIT','Refresh this entry before saving.');
 if(row.program!==p.code&&(row.trip_id||row.protected_source||row.restriction_note))throw new AdminError(409,'DESIGNATION_PROTECTED','This entry has a trip, source delivery, or donor restriction. Correct that source or restriction before changing its ministry.');
 const kind=line(b.kind||row.kind,30,true);if(!kinds.includes(kind)||kind==='disbursement'&&p.classification!=='partner'||p.classification==='partner'&&kind==='expense')throw new AdminError(422,'INVALID_KIND','Choose a valid transaction type for this ministry.');
 if(row.kind!==kind&&row.created_in!=='consolidated')throw new AdminError(409,'SOURCE_KIND_PROTECTED','Change this transaction type in its original workspace.');
 if((row.kind==='receipt')!==(kind==='receipt')&&kind!=='transfer'&&row.kind!=='transfer')throw new AdminError(422,'INVALID_KIND','Income and outgoing transactions cannot be interchanged.');
 if(row.kind==='transfer'&&kind!=='transfer')throw new AdminError(409,'TRANSFER_PROTECTED','A transfer cannot be changed into a second receipt.');
 const match=await env.DB.prepare('SELECT bank_id FROM ministry_bank_matches WHERE entry_key=?').bind(id).first();if(match&&row.kind!==kind)throw new AdminError(409,'BANK_MATCH_PROTECTED','Undo the bank match before changing this entry type.');
 const statements=[revisionGuard(env,id,row.revision)];
 if(row.created_in==='consolidated'&&kind==='transfer'&&row.kind!=='transfer')statements.push(env.DB.prepare("UPDATE ledger_entries SET charitable_amount=0,accounting_class='internal_transfer' WHERE id=?").bind(row.source_id));
 const oldP=await env.DB.prepare('SELECT classification FROM ministry_finance_programs WHERE code=?').bind(row.program).first<{classification:string}>();
 const oldSign=signed(row),newSign=['expense','disbursement','refund'].includes(kind)?-row.net_cents:kind==='transfer'?0:row.net_cents;
 if(oldP?.classification==='partner')statements.push(partnerGuard(env,row.program,-(row.kind==='transfer'?0:oldSign)+(p.code===row.program?newSign:0)));
 if(p.classification==='partner'&&p.code!==row.program)statements.push(partnerGuard(env,p.code,newSign));
 statements.push(env.DB.prepare(`INSERT INTO ministry_finance_assignments(entry_key,program,kind,restriction_note,reason,revision,updated_at,actor) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(entry_key) DO UPDATE SET program=excluded.program,kind=excluded.kind,restriction_note=excluded.restriction_note,reason=excluded.reason,revision=excluded.revision,updated_at=excluded.updated_at,actor=excluded.actor`).bind(id,p.code,kind,restriction,reason,row.revision+1,new Date().toISOString(),a.raw.id),history(env,id,'assigned',{from:row.program,to:p.code,kind,restrictionNote:restriction,reason},a.raw.id));
 await transaction(env,statements);return adminJson({success:true});
}
async function editNative(request:Request,env:AdminEnv,a:Access,id:string,voidEntry=false){
 const row=await entry(env,id,a),b=await readAdminJson(request);
 if(row.created_in!=='consolidated')throw new AdminError(409,'SOURCE_EDIT_REQUIRED','Edit this original record in its HS or CSM workspace.');
 if(!a.allEdit&&!(a.hsEdit&&row.program==='HS'||a.csmEdit&&row.program==='CSM'))throw new AdminError(403,'ACCESS_DENIED','You cannot edit this entry.');
 if(b.revision!==row.revision)throw new AdminError(409,'STALE_EDIT','Refresh this entry before editing.');
 if(await env.DB.prepare('SELECT bank_id FROM ministry_bank_matches WHERE entry_key=?').bind(id).first())throw new AdminError(409,'BANK_MATCH_PROTECTED','Undo the bank match before editing or voiding this entry.');
 const reason=line(b.reason,1000,true),now=new Date().toISOString(),p=await env.DB.prepare('SELECT classification FROM ministry_finance_programs WHERE code=?').bind(row.program).first<{classification:string}>();
 const statements=[revisionGuard(env,id,row.revision)];
 if(voidEntry){
  if(p?.classification==='partner')statements.push(partnerGuard(env,row.program,-(row.kind==='transfer'?0:signed(row))));
  statements.push(env.DB.prepare('UPDATE ministry_finance_assignments SET voided_at=?,revision=revision+1,reason=?,actor=?,updated_at=? WHERE entry_key=?').bind(now,reason,a.raw.id,now,id),history(env,id,'voided',{reason},a.raw.id));
 }else{
  const gross=cents(b.grossCents),fee=cents(b.feeCents??0,true);if(fee>=gross||row.kind!=='receipt'&&fee)throw new AdminError(422,'INVALID_FEE','Check gross and fees.');
  const net=gross-fee,details={date:date(b.date),name:line(b.name,180,true),method:line(b.method,60,true),reference:line(b.reference,160),note:line(b.note,2000),gross,fee,reason};
  if(p?.classification==='partner')statements.push(partnerGuard(env,row.program,(row.kind==='transfer'?0:signed({...row,net_cents:net})-signed(row))));
  statements.push(env.DB.prepare('UPDATE ledger_entries SET transaction_date=?,name=?,payment_type=?,check_number=?,note=?,gross=?,fee=?,net=?,amount=?,charitable_amount=CASE WHEN charitable_amount>0 THEN ? ELSE 0 END,updated_at=? WHERE id=?').bind(details.date,details.name,details.method,details.reference||null,details.note||null,gross/100,fee/100,net/100,net/100,gross/100,now,row.source_id),env.DB.prepare('UPDATE ministry_finance_assignments SET revision=revision+1,reason=?,actor=?,updated_at=? WHERE entry_key=?').bind(reason,a.raw.id,now,id),history(env,id,'details_corrected',details,a.raw.id));
 }
 await transaction(env,statements);return adminJson({success:true});
}
async function bank(request:Request,env:AdminEnv,a:Access,path:string){
 if(!a.all||request.method!=='GET'&&!a.allEdit)throw new AdminError(403,'ACCESS_DENIED','CSM finance access is required for the shared bank inbox.');
 if(request.method==='GET'&&path===base+'/bank'){const rows=await env.DB.prepare('SELECT b.*, (SELECT json_group_array(entry_key) FROM ministry_bank_matches m WHERE m.bank_id=b.id) AS entry_keys FROM ministry_bank_rows b ORDER BY transaction_date DESC,id LIMIT 200').all();return adminJson({rows:rows.results});}
 if(request.method==='POST'&&path===base+'/bank/import'){
  const b=await readAdminJson(request),account=line(b.accountLabel,100,true),file=line(b.fileName,180,true);if(!Array.isArray(b.rows)||!b.rows.length||b.rows.length>100)throw new AdminError(422,'INVALID_IMPORT','Import between 1 and 100 reviewed rows at a time.');
  const seen=new Map<string,number>(),pending:{hash:string;statement:D1PreparedStatement}[]=[];let added=0;
  for(const raw of b.rows){const r=raw as Record<string,unknown>,d=date(r.date),description=line(r.description,500,true),amount=r.amountCents;if(typeof amount!=='number'||!Number.isSafeInteger(amount)||!amount||Math.abs(amount)>1000000000)throw new AdminError(422,'INVALID_AMOUNT','Each bank row needs a valid signed amount.');
   const identity=JSON.stringify([account.toLowerCase(),d,description.toLowerCase(),amount]),occurrence=(seen.get(identity)||0)+1;seen.set(identity,occurrence);
   const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(identity+':'+occurrence));const hash=Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
   pending.push({hash,statement:env.DB.prepare('INSERT OR IGNORE INTO ministry_bank_rows(id,account_label,external_key,transaction_date,description,amount_cents,source_file,created_at) VALUES(?,?,?,?,?,?,?,?)').bind(crypto.randomUUID(),account,hash,d,description,amount,file,new Date().toISOString())});
  }
  const existing=await env.DB.prepare(`SELECT external_key FROM ministry_bank_rows WHERE external_key IN (${pending.map(()=>'?').join(',')})`).bind(...pending.map(p=>p.hash)).all<{external_key:string}>(),keys=new Set(existing.results.map(r=>r.external_key));
  const statements=pending.filter(p=>!keys.has(p.hash)).map(p=>p.statement);
  if(statements.length){const results=await env.DB.batch([...statements,history(env,'bank:import','bank_imported',{account,file,rows:b.rows.length},a.raw.id)]);added=results.slice(0,-1).reduce((sum,r)=>sum+Number(r.meta.changes||0),0);}
  return adminJson({added,skipped:b.rows.length-added,message:'Bank rows are awaiting review; no gifts or income were created.'});
 }
 const m=path.match(/\/bank\/([a-f0-9-]{36})$/i);
 if(m&&request.method==='PUT'){
  const b=await readAdminJson(request),row=await env.DB.prepare('SELECT * FROM ministry_bank_rows WHERE id=?').bind(m[1]).first<{id:string;revision:number;amount_cents:number;state:string}>();if(!row)throw new AdminError(404,'NOT_FOUND','Bank row not found.');if(b.revision!==row.revision)throw new AdminError(409,'STALE_EDIT','Refresh the bank inbox.');
  const note=line(b.note,1000,true),state=line(b.state,20,true);if(!['review','ignored','matched'].includes(state))throw new AdminError(422,'INVALID_STATE','Choose review, matched, or ignored.');
  const ids=Array.isArray(b.entryKeys)?b.entryKeys.map(key):[];if(ids.length>100||new Set(ids).size!==ids.length)throw new AdminError(422,'INVALID_MATCH','Choose unique entries.');
  const selected=ids.length?(await env.DB.prepare(`SELECT * FROM ministry_finance_entries WHERE entry_key IN (${ids.map(()=>'?').join(',')}) AND (${a.scope})`).bind(...ids).all<Entry>()).results:[];
  if(selected.length!==ids.length)throw new AdminError(404,'NOT_FOUND','One of the selected entries is no longer available.');
  let total=0;for(const e of selected){if(e.kind==='transfer')throw new AdminError(422,'TRANSFER_MATCH','Match the original receipts or expenses, not an internal transfer record.');total+=signed(e);}
  if(state==='matched'&&(!ids.length||total!==row.amount_cents))throw new AdminError(422,'MATCH_TOTAL','The selected entries must equal the bank amount exactly.');
  if(state!=='matched'&&ids.length)throw new AdminError(422,'INVALID_MATCH','Only matched bank rows can have linked entries.');
  const now=new Date().toISOString(),statements=[env.DB.prepare('INSERT INTO ministry_finance_guards SELECT CASE WHEN EXISTS(SELECT 1 FROM ministry_bank_rows WHERE id=? AND revision=?) THEN 1 ELSE 0 END').bind(row.id,row.revision),env.DB.prepare('DELETE FROM ministry_bank_matches WHERE bank_id=?').bind(row.id)];
  if(ids.length)statements.push(env.DB.prepare(`INSERT INTO ministry_finance_guards SELECT CASE WHEN COUNT(*)=${ids.length} AND SUM(CASE WHEN kind IN ('expense','disbursement','refund') THEN -net_cents ELSE net_cents END)=${row.amount_cents} AND SUM(CASE WHEN kind='transfer' THEN 1 ELSE 0 END)=0 THEN 1 ELSE 0 END FROM ministry_finance_entries WHERE entry_key IN (${ids.map(()=>'?').join(',')}) AND (${a.scope})`).bind(...ids));
  for(const id of ids)statements.push(env.DB.prepare(`INSERT INTO ministry_bank_matches SELECT ?,entry_key,CASE WHEN kind IN ('expense','disbursement','refund') THEN -net_cents ELSE net_cents END,?,? FROM ministry_finance_entries WHERE entry_key=? AND (${a.scope})`).bind(row.id,a.raw.id,now,id));
  statements.push(env.DB.prepare('UPDATE ministry_bank_rows SET state=?,note=?,revision=revision+1 WHERE id=?').bind(state,note,row.id),history(env,'bank:'+row.id,'bank_reviewed',{state,entryKeys:ids,note},a.raw.id));
  try{await transaction(env,statements);}catch(error){if(error instanceof Error&&/UNIQUE constraint failed.*entry_key/.test(error.message))throw new AdminError(409,'ALREADY_MATCHED','An entry is already matched to another bank row.');throw error;}
  return adminJson({success:true});
 }
 throw new AdminError(404,'NOT_FOUND','Not found.');
}
async function grants(request:Request,env:AdminEnv,a:Access,path:string){
 const root=base+'/grants';
 if(path===root+'/contacts')return await grantPeople(request,env,a);
 const evidence=path.match(/\/grants\/([a-f0-9-]{36})\/documents(?:\/([a-f0-9-]{36}))?$/i);
 if(evidence)return await grantDocuments(request,env,a,evidence[1]!,evidence[2]);
 if(request.method==='GET'&&path===root){
 const rows=await env.DB.prepare(`SELECT g.*, COALESCE((SELECT SUM(credit_cents) FROM ministry_grant_receipts WHERE grant_id=g.id),0) AS received_cents,(SELECT json_group_array(json_object('key',entry_key,'gross',credit_cents,'net',recorded_net_cents)) FROM ministry_grant_receipts WHERE grant_id=g.id) AS applied_receipts FROM ministry_grants g WHERE ${a.scope} ORDER BY name LIMIT 500`).all();
 const programs=await env.DB.prepare("SELECT code,name FROM ministry_finance_programs WHERE active=1 AND code IN ('HS','CSM')"+(a.all?'':" AND code IN ("+[...(a.hs?["'HS'"]:[]),...(a.csm?["'CSM'"]:[])].join(',')+")")+" ORDER BY code").all();
 return adminJson({grants:rows.results,programs:programs.results,canEdit:a.allEdit||a.hsEdit||a.csmEdit,editablePrograms:[...(a.allEdit||a.hsEdit?['HS']:[]),...(a.allEdit||a.csmEdit?['CSM']:[])],canLinkContacts:grantPeoplePermission(a),canCreateContacts:grantPeoplePermission(a,true)&&(a.allEdit||a.hsEdit||a.csmEdit)});
 }
 if(request.method==='POST'&&path===root || request.method==='PUT'&&/^\/admin\/ministry-finances\/grants\/[0-9a-f-]{36}$/.test(path)){
 const b=await readAdminJson(request),p=await program(env,b.program,a);
 if(!['HS','CSM'].includes(p.code))throw new AdminError(422,'INVALID_PROGRAM','Choose Christian Steps or Hope Sojourns.');
 const status=line(b.status,20,true);if(!['draft','submitted','awarded','declined','closed'].includes(status))throw new AdminError(422,'INVALID_STATUS','Choose a grant status.');
 const url=line(b.documentsUrl,1500);if(url){let u:URL;try{u=new URL(url);}catch{throw new AdminError(422,'INVALID_URL','Use a private HTTPS document link.');}if(u.protocol!=='https:'||u.username||u.password)throw new AdminError(422,'INVALID_URL','Use a private HTTPS document link.');}
 let contactName=line(b.contact,300);
 const value=[p.code,line(b.name,180,true),line(b.funder,180,true),contactName,url,status,b.submittedDate?date(b.submittedDate):null,b.awardDate?date(b.awardDate):null,b.dueDate?date(b.dueDate):null,cents(b.requestedCents),cents(b.awardCents??0,true),line(b.notes,2000)];
 const id=request.method==='POST'?crypto.randomUUID():path.split('/').at(-1)!;
 const existing=request.method==='PUT'?await env.DB.prepare(`SELECT program,revision,contact_person_id,contact FROM ministry_grants WHERE id=? AND (${a.scope})`).bind(id).first<{program:string;revision:number;contact_person_id:string|null;contact:string}>():null;
 if(request.method==='PUT'&&!existing)throw new AdminError(404,'NOT_FOUND','Grant not found.');
 if(existing){await program(env,existing.program,a);if(existing.program!==p.code||b.revision!==existing.revision)throw new AdminError(409,'GRANT_CHANGED','Grant ministry cannot change. Refresh before saving.');}
 let personId=existing?.contact_person_id??null;
 if(b.contactPersonId!==undefined&&b.contactPersonId!==personId){
  if(b.contactPersonId===null||b.contactPersonId===''){if(!grantPeoplePermission(a))throw new AdminError(403,'PEOPLE_ACCESS','Hope Sojourns People access is required to unlink a contact.');personId=null;}
  else {const person=await resolveGrantContact(env,a,b.contactPersonId);personId=person.id;contactName=person.name;}
 }
 if(personId&&personId===existing?.contact_person_id)contactName=existing.contact;
 value[3]=contactName;
 const stmt=existing?env.DB.prepare('UPDATE ministry_grants SET program=?,name=?,funder=?,contact=?,documents_url=?,status=?,submitted_date=?,award_date=?,due_date=?,requested_cents=?,award_cents=?,notes=?,contact_person_id=?,revision=revision+1 WHERE id=? AND revision=?').bind(...value,personId,id,existing.revision):env.DB.prepare('INSERT INTO ministry_grants(program,name,funder,contact,documents_url,status,submitted_date,award_date,due_date,requested_cents,award_cents,notes,contact_person_id,id) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)').bind(...value,personId,id);
 try{await transaction(env,[...(existing?[env.DB.prepare('INSERT INTO ministry_finance_guards SELECT CASE WHEN EXISTS(SELECT 1 FROM ministry_grants WHERE id=? AND revision=?) THEN 1 ELSE 0 END').bind(id,existing.revision)]:[]),stmt,history(env,'grant:'+id,existing?'grant_updated':'grant_added',{status},a.raw.id)]);}
 catch(e){if(e instanceof Error&&e.message.includes('grant award below'))throw new AdminError(409,'CREDIT_PROTECTED','Award and status must preserve recorded payments.');throw e;}
 return adminJson({id},existing?200:201);
 }
 const id=path.match(/\/grants\/([0-9a-f-]{36})\/receipts$/)?.[1];
 if(id&&request.method==='POST'){
 const g=await env.DB.prepare(`SELECT program FROM ministry_grants WHERE id=? AND (${a.scope})`).bind(id).first<{program:string}>();if(!g)throw new AdminError(404,'NOT_FOUND','Grant not found.');
 await program(env,g.program,a);
 const b=await readAdminJson(request);
 if(b.mode==='unlink'){
 const receipt=key(b.entryKey);
 const found=await env.DB.prepare('SELECT 1 FROM ministry_grant_receipts WHERE grant_id=? AND entry_key=?').bind(id,receipt).first();
 if(!found)throw new AdminError(404,'NOT_FOUND','Linked payment not found.');
 await transaction(env,[env.DB.prepare('DELETE FROM ministry_grant_receipts WHERE grant_id=? AND entry_key=?').bind(id,receipt),history(env,'grant:'+id,'receipt_unlinked',{entryKey:receipt},a.raw.id)]);
 return adminJson({success:true});
 }
 if(b.mode==='record')return await create(request,env,a,{id,body:b,program:g.program});
 if(b.mode!=='link'||b.originalReceipt!==true)throw new AdminError(422,'CHECK_PAYMENT','Confirm this is the original payment, not a bank payout.');
 const e=await entry(env,key(b.entryKey),a),ref=line(b.evidenceKey,160,true).toLowerCase();
 if(e.program!==g.program||e.kind!=='receipt'||/\b(paypal transfer|venmo transfer|transfer from paypal|transfer from venmo|payout|settlement)\b/i.test([e.counterparty,e.note,e.method].join(' ')))throw new AdminError(422,'INVALID_RECEIPT','Choose the original receipt for this ministry, not a payout or transfer.');
 try{await transaction(env,[env.DB.prepare('INSERT INTO ministry_grant_receipts VALUES(?,?,?,?,?)').bind(id,e.entry_key,e.gross_cents,e.net_cents,ref),history(env,'grant:'+id,'receipt_linked',{entryKey:e.entry_key,creditCents:e.gross_cents},a.raw.id)]);}catch(e){if(e instanceof Error&&/grant award exceeded|grant receipt changed|UNIQUE constraint failed/.test(e.message))throw new AdminError(409,'CHECK_PAYMENT','Payment is already linked, exceeds the award, or is no longer eligible.');throw e;}
 return adminJson({success:true});
 }
 throw new AdminError(404,'NOT_FOUND','Not found.');
}


export async function handleMinistryFinances(request:Request,env:AdminEnv,path:string):Promise<Response>{
 try{
  const a=await access(request,env);
  if(path===base+'/grants'||path.startsWith(base+'/grants/'))return await grants(request,env,a,path);
  if(request.method==='GET'&&path===base)return await list(request,env,a);
  if(request.method==='POST'&&path===base+'/entries')return await create(request,env,a);
  if(path.startsWith(base+'/bank'))return await bank(request,env,a,path);
  if(request.method==='POST'&&path===base+'/programs'){
   if(!a.allEdit)throw new AdminError(403,'ACCESS_DENIED','CSM finance edit access is required.');const b=await readAdminJson(request),name=line(b.name,160,true),code='PARTNER_'+crypto.randomUUID().replaceAll('-','').slice(0,12);
   await env.DB.batch([env.DB.prepare("INSERT INTO ministry_finance_programs(code,name,classification) VALUES(?,?,'partner')").bind(code,name),auditStatement(env,'ministry_finances',code,'partner_added',{name})]);return adminJson({code},201);
  }
  if(request.method==='GET'&&path===base+'/export.csv'){
   const f=filters(request,a),rows=await env.DB.prepare(`SELECT * FROM ministry_finance_entries WHERE ${f.where} ORDER BY transaction_date,entry_key LIMIT 20001`).bind(...f.values).all<Entry>();if(rows.results.length>20000)throw new AdminError(422,'EXPORT_LIMIT','Filter your export to 20,000 entries or fewer.');
   const escape=(v:unknown)=>'"'+String(v??'').replace(/^[=+@\-\t\r]/,"'$&").replaceAll('"','""')+'"';
   const header=['Entry','Date','Ministry','Type','Name','Gross USD','Fees USD','Net USD','Method','Reference','Restriction','Note','Source'];const body=rows.results.map(r=>[r.entry_key,r.transaction_date,r.program,r.kind,r.counterparty,(r.gross_cents/100).toFixed(2),(r.fee_cents/100).toFixed(2),(r.net_cents/100).toFixed(2),r.method,r.reference,r.restriction_note,r.note,r.source_name].map(escape).join(','));
   return new Response('\uFEFF'+header.map(escape).join(',')+'\r\n'+body.join('\r\n'),{headers:{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="ministry-finances.csv"','Cache-Control':'no-store, private'}});
  }
  const m=path.match(/\/entries\/([^/]+)(?:\/(history|details|void))?$/);if(m){const id=key(decodeURIComponent(m[1]!));if(request.method==='PUT'&&!m[2])return await assign(request,env,a,id);if(request.method==='PUT'&&m[2]==='details')return await editNative(request,env,a,id);if(request.method==='POST'&&m[2]==='void')return await editNative(request,env,a,id,true);if(request.method==='GET'&&m[2]==='history'){await entry(env,id,a);const rows=await env.DB.prepare('SELECT action,payload_json,actor,created_at FROM ministry_finance_history WHERE entry_key=? ORDER BY created_at DESC LIMIT 100').bind(id).all();return adminJson({history:rows.results});}}
  throw new AdminError(404,'NOT_FOUND','Not found.');
 }catch(error){if(error instanceof AdminError)return adminJson({error:error.message,code:error.code},error.status);if(error instanceof Error&&error.message.includes('unlink grant payment'))return adminJson({error:'Unlink this payment in the grant tracker before changing the ledger receipt.',code:'GRANT_LINKED'},409);throw error;}
}
