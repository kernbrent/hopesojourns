import { AdminError,adminJson,authenticate,readAdminJson,type AdminEnv } from './admin';
import {can} from './mmt-permissions';

const SCHEMA='hs-journey-estimate/v1';
const moneyFields=['fee','fixedPrice','contingency','leaderDailyRate','overhead','airfare','food','lodging','transportation','excursions','visas','insurance','usGround','parking'] as const;
type RecordValue=Record<string,unknown>;
const record=(x:unknown):x is RecordValue=>typeof x==='object'&&x!==null&&!Array.isArray(x);
const invalid=(message:string)=>new AdminError(422,'INVALID_ESTIMATE',message);
function number(x:unknown,field:string,max:number,integer=false):number{
 if(typeof x!=='number'||!Number.isFinite(x)||x<0||x>max||(integer&&!Number.isInteger(x)))throw invalid(field+' must be between 0 and '+max+(integer?' (a whole number).':'.'));return x;
}
function label(x:unknown,field:string,required=false):string{
 if(typeof x!=='string'||x.length>100||/[\u0000-\u001f\u007f]/.test(x)||(required&&!x.trim()))throw invalid(field+' must use '+(required?'1 to ':'up to ')+'100 printable characters.');return x;
}
export function normalizeEstimate(input:unknown):RecordValue{
 if(!record(input))throw invalid('The estimate must contain an object.');
 if(typeof input.feeMode!=='string'||!['fixed','percent'].includes(input.feeMode)||typeof input.priceMode!=='string'||!['fixed','suggested'].includes(input.priceMode)||typeof input.leaderContingency!=='boolean')throw invalid('The fee, price or contingency setting is invalid.');
 const result:RecordValue={name:label(input.name,'Estimate name',true),payers:number(input.payers,'Paying travelers',10000,true),leaders:number(input.leaders,'Non-paying leaders',10000,true),target:number(input.target,'Expected travelers',10000,true),sharePct:number(input.sharePct,'Leader share percent',1000),feeMode:input.feeMode,priceMode:input.priceMode,leaderContingency:input.leaderContingency,leaderDays:number(input.leaderDays,'Leader days',366,true)};
 for(const key of moneyFields)result[key]=number(input[key],key,key==='fee'&&input.feeMode==='percent'?1000:1000000);
 if(!Array.isArray(input.donations)||input.donations.length>100)throw invalid('Enter no more than 100 ministry gifts.');
 result.donations=input.donations.map(d=>{if(!record(d))throw invalid('Ministry gifts must be named amounts.');return {name:label(d.name,'Ministry name'),amount:number(d.amount,'Ministry gift',1000000)}});
 return result;
}
type StoredEstimate={estimate_json:string;revision:number;updated_at:string};
export async function handleTripEstimate(request:Request,env:AdminEnv,tripId:string):Promise<Response>{
 const write=request.method==='PUT';
 const session=await authenticate(request,env,write);
 const trip=await env.DB.prepare('SELECT id,title,paying_traveler_count FROM trips WHERE id=?').bind(tripId).first<{id:string;title:string;paying_traveler_count:number}>();
 if(!trip)throw new AdminError(404,'TRIP_NOT_FOUND','That trip could not be found.');
 const canEdit=can(session.user,'trips',true);
 if(!write){
  const existing=await env.DB.prepare('SELECT estimate_json,revision,updated_at FROM trip_planning_estimates WHERE trip_id=?').bind(tripId).first<StoredEstimate>();
  return adminJson({schema:SCHEMA,trip:{id:trip.id,title:trip.title,payingTravelerCount:trip.paying_traveler_count},canEdit,estimate:existing?normalizeEstimate(JSON.parse(existing.estimate_json)):null,revision:existing?.revision??0,updatedAt:existing?.updated_at??null});
 }
 if(!canEdit)throw new AdminError(403,'ACCESS_DENIED','Trip edit access is required to save an estimate.');
 const body=await readAdminJson(request);
 if(body.schema!==SCHEMA)throw invalid('The estimate format is not supported.');
 const estimate=normalizeEstimate(body.estimate);
 const revision=number(body.revision,'Estimate revision',1000000000,true);
 const updatedAt=new Date().toISOString(),json=JSON.stringify(estimate),saveId=crypto.randomUUID();
 // UPDATE/INSERT guards prevent an older open editor from replacing a newer estimate.
 // The guarded audit uses this unique write identifier within the same D1 batch.
 const writeStatement=revision===0
  ? env.DB.prepare('INSERT INTO trip_planning_estimates(trip_id,estimate_json,revision,created_at,updated_at,updated_by,save_id) VALUES(?,?,1,?,?,?,?) ON CONFLICT(trip_id) DO NOTHING').bind(tripId,json,updatedAt,updatedAt,session.user.id,saveId)
  : env.DB.prepare('UPDATE trip_planning_estimates SET estimate_json=?,revision=revision+1,updated_at=?,updated_by=?,save_id=? WHERE trip_id=? AND revision=?').bind(json,updatedAt,session.user.id,saveId,tripId,revision);
 const event=env.DB.prepare(`INSERT INTO audit_events(id,entity_type,entity_id,event_type,metadata_json,created_at,actor_user_id)
 SELECT ?, 'trip_planning_estimate', ?, 'saved', ?, ?, ? WHERE EXISTS (SELECT 1 FROM trip_planning_estimates WHERE trip_id=? AND save_id=?)`).bind(crypto.randomUUID(),tripId,JSON.stringify({revision:revision+1}),updatedAt,session.user.id,tripId,saveId);
 const result=await env.DB.batch([writeStatement,event]);
 if(result[0]?.meta.changes!==1)throw new AdminError(409,'ESTIMATE_CONFLICT','A more recent estimate revision was saved. Reload the estimate and review before saving.');
 return adminJson({schema:SCHEMA,estimate,revision:revision+1,updatedAt,canEdit});
}
