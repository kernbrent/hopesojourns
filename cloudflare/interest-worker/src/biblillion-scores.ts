import {AdminError,adminJson,readAdminJson,type AdminEnv} from './admin';
import {playerName} from '../../../preview/biblillion/player-names.js';
import {BANK_VERSION} from '../../../preview/biblillion/content.js';
import {ARRIVAL_TIERS} from '../../../preview/biblillion/rewards.js';
const UUID=/^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i;
export const scoreHash=async(value:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),n=>n.toString(16).padStart(2,'0')).join('');
const total=`(r.base_points+CASE WHEN r.stamps=7 THEN 150 ELSE 0 END+CASE ${ARRIVAL_TIERS.map(t=>`WHEN r.base_points>=${t.min} THEN ${t.bonus}`).join(' ')} ELSE 0 END)`;
export async function scoreBoard(request:Request,env:AdminEnv){
 if(request.method==='GET'){
  const rows=await env.DB.prepare(`SELECT CASE WHEN n.status='approved' THEN n.name ELSE 'Traveler' END name,${total} score,r.round_day day,r.mode,r.destination_id destination FROM biblillion_leaderboard l JOIN biblillion_rounds r ON r.id=l.round_id JOIN biblillion_player_names n ON n.id=l.name_id WHERE l.hidden=0 AND n.status!='rejected' AND r.result_count=7 AND r.bank_version=? ORDER BY score DESC,l.published_at,r.id LIMIT 5`).bind(BANK_VERSION).all();
  return adminJson({scores:rows.results});
 }
 if(request.method!=='POST')throw new AdminError(405,'METHOD','Use GET or POST.');
 if(request.headers.get('origin')!==new URL(request.url).origin)throw new AdminError(403,'ORIGIN','Post scores from this website.');
 const b=await readAdminJson(request,1024);if(Object.keys(b).some(k=>!['roundId','secret','name'].includes(k)))throw new AdminError(422,'FIELDS','Submit a name and a recorded round only.');
 const checked=playerName(b.name);if(!checked.ok)throw new AdminError(422,'PLAYER_NAME',checked.message!);
 if(typeof b.roundId!=='string'||!UUID.test(b.roundId)||typeof b.secret!=='string'||!/^[a-f\d]{64}$/i.test(b.secret))throw new AdminError(422,'SCORE','Use a completed journey recorded by this browser.');
 const proof=await scoreHash(b.secret),round=await env.DB.prepare('SELECT result_count,publication_key_hash,bank_version FROM biblillion_rounds WHERE id=?').bind(b.roundId).first<{result_count:number;publication_key_hash:string;bank_version:string}>();
 if(!round||round.publication_key_hash!==proof)throw new AdminError(403,'SCORE_OWNER','Only this journey’s browser can post its score. Earlier journeys may not have publication proof; play a fresh round.');
 if(round.result_count!==7||round.bank_version!==BANK_VERSION)throw new AdminError(422,'INCOMPLETE','Finish all seven questions and allow stats to record before posting.');
 const name=checked.name!,normalized=name.toLowerCase(),now=new Date().toISOString();
 const existing=await env.DB.prepare('SELECT status FROM biblillion_player_names WHERE normalized_name=?').bind(normalized).first<{status:string}>();
 if(existing?.status==='rejected')throw new AdminError(422,'PLAYER_NAME','This name is unavailable. Choose another friendly name.');
 await env.DB.batch([
  env.DB.prepare('INSERT OR IGNORE INTO biblillion_player_names(id,name,normalized_name,created_at) VALUES(?,?,?,?)').bind(crypto.randomUUID(),name,normalized,now),
  env.DB.prepare('INSERT INTO biblillion_leaderboard(round_id,name_id,published_at) SELECT ?,id,? FROM biblillion_player_names WHERE normalized_name=? ON CONFLICT(round_id) DO UPDATE SET name_id=excluded.name_id').bind(b.roundId,now,normalized)
 ]);
 const saved=await env.DB.prepare('SELECT status FROM biblillion_player_names WHERE normalized_name=?').bind(normalized).first<{status:string}>();
 return adminJson({saved:true,name,status:saved?.status||'pending'},201);
}
