import {readFileSync} from 'node:fs';
import {describe,it,expect} from 'vitest';
import {ministryFixture} from './ministry-fixture';
describe('production gift preservation migration',()=>{
 it('retains gift rows, evidence, movement history and constraints while admitting existing Check/Cash records',async()=>{
  const f=await ministryFixture('0080_ministry_finances.sql');
  f.sqlite.exec(`INSERT INTO csm_ops_personal_gifts(id,donor_id,donor_json,received_by,method,gift_date,amount_cents,reference,note,request_json,created_at,actor) VALUES('gift-preserve','donor','{}','Receiver','Personal Venmo','2026-12-14',10000,'reference','Existing note','{}','2026-12-14','actor');
   INSERT INTO csm_ops_personal_gift_movements(id,gift_id,kind,movement_date,amount_cents,reference,description,request_json,created_at,actor) VALUES('movement-preserve','gift-preserve','fee','2026-12-14',200,'fee','Existing fee','{}','2026-12-14','actor');
   INSERT INTO csm_ops_personal_gift_files(id,gift_id,object_key,file_name,media_type,size_bytes,created_at,actor) VALUES('file-preserve','gift-preserve','original-object','evidence.pdf','application/pdf',123,'2026-12-14','actor');
   INSERT INTO csm_ops_personal_gift_history(id,gift_id,action,details_json,actor,created_at) VALUES('history-preserve','gift-preserve','created','{}','actor','2026-12-14');`);
  const tables=['personal_gifts','personal_gift_movements','personal_gift_files','personal_gift_history'];
  const before=tables.map(t=>f.sqlite.prepare('SELECT * FROM csm_ops_'+t).all());
  const migration=readFileSync(new URL('../migrations/0081_preserve_csm_gift_overrides.sql',import.meta.url),'utf8');
  f.sqlite.exec('BEGIN;'+migration+'COMMIT;');
  tables.forEach((t,i)=>expect(f.sqlite.prepare('SELECT * FROM csm_ops_'+t).all()).toEqual(before[i]));
  expect(f.sqlite.prepare('PRAGMA foreign_key_check').all()).toEqual([]);
  f.sqlite.exec("UPDATE csm_ops_personal_gifts SET method='Check' WHERE id='gift-preserve'");
  expect(f.sqlite.prepare("SELECT method FROM csm_ops_personal_gifts WHERE id='gift-preserve'").get()?.method).toBe('Check');
  expect(()=>f.sqlite.exec("INSERT INTO csm_ops_personal_gift_files(id,gift_id,object_key,file_name,media_type,size_bytes,created_at,actor) VALUES('bad','missing','key','file','image/png',1,'2026-12-14','actor')")).toThrow();
 });
});
