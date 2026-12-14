// Snapshot the existing CSM application for the isolated, same-origin test portal.
// Deliberately never reads a database, credentials, uploads, or live application.
import {readFile,writeFile,mkdir,readdir,copyFile} from 'node:fs/promises';
import path from 'node:path';
const root=process.cwd(),source=path.resolve(root,'../christiansteps');
const destination=path.join(root,'cloudflare/csm-test-worker');
const schemas={};
for(const [directory,prefix] of [['migrations','csm_ops_'],['ledger-migrations','csm_books_']]){
 const files=(await readdir(path.join(source,'worker',directory))).filter(f=>f.endsWith('.sql')).sort();
 const sql=(await Promise.all(files.map(f=>readFile(path.join(source,'worker',directory,f),'utf8')))).join('\n');
 const names=[...sql.matchAll(/CREATE\s+(?:UNIQUE\s+)?(?:TABLE|INDEX|TRIGGER|VIEW)\s+(?:IF NOT EXISTS\s+)?([a-z_][a-z_0-9]*)/gi)].map(m=>m[1]);
 const mapping=Object.fromEntries([...new Set(names)].map(n=>[n,prefix+n]));schemas[directory]=mapping;
 const rewritten=sql.replace(/'(?:''|[^'])*'|\b[a-z_][a-z_0-9]*\b/gi,t=>mapping[t]||t).replace(/^PRAGMA[^;]*;/gmi,'');
 await mkdir(destination,{recursive:true});
 await writeFile(path.join(destination,directory+'.sql'),rewritten);
}
await writeFile(path.join(destination,'namespaces.json'),JSON.stringify(schemas,null,2)+'\n');
// Keep the backend source in this checkout so builds do not depend on a sibling repo.
await mkdir(path.join(destination,'vendor'),{recursive:true});
for(const name of await readdir(path.join(source,'worker/src')))if(name.endsWith('.ts'))await copyFile(path.join(source,'worker/src',name),path.join(destination,'vendor',name));
await copyFile(path.join(source,'worker/worker-configuration.d.ts'),path.join(destination,'worker-configuration.d.ts'));
await writeFile(path.join(root,'cloudflare/interest-worker/migrations/0079_consolidated_csm_schema.sql'),
 '-- Isolated CSM schemas, adapted from the CSM application on 2026-12-14.\n'+await readFile(path.join(destination,'migrations.sql'),'utf8')+'\n'+await readFile(path.join(destination,'ledger-migrations.sql'),'utf8'));
const paletteText=await readFile(path.join(root,'styles.css'),'utf8');
const palette=[...paletteText.matchAll(/--([\w-]+):\s*#([0-9a-f]{6})/gi)].map(([,name,hex])=>({name,rgb:[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16))}));
function token(rgb){return palette.reduce((best,p)=>p.rgb.reduce((s,v,i)=>s+(v-rgb[i])**2,0)<best.distance?{name:p.name,distance:p.rgb.reduce((s,v,i)=>s+(v-rgb[i])**2,0)}:best,{distance:Infinity}).name;}
function colorize(css){return css.replace(/#[\da-f]{3,8}\b|rgba?\([\d.,\s]+\)|\b(?:white|black)\b/gi,c=>{
 if(/^rgba?\(/i.test(c)){const n=c.match(/[\d.]+/g).map(Number),name=token(n.slice(0,3));if(n.length===4){const p=palette.find(p=>p.name===name);const channels=[...paletteText.matchAll(/--([\w-]+)-rgb:\s*([\d, ]+)/g)].find(([,k])=>k===name);return channels?`rgba(var(--${name}-rgb),${n[3]})`:`var(--${name})`;}return `var(--${name})`;}
 const hex=c==='white'?'ffffff':c==='black'?'000000':c.slice(1);const full=hex.length===3?hex.split('').map(x=>x+x).join(''):hex.slice(0,6);return `var(--${token([0,2,4].map(i=>parseInt(full.slice(i,i+2),16)))})`;
 });}
async function assets(relative=''){
 for(const entry of await readdir(path.join(source,'admin',relative),{withFileTypes:true})){
  const rel=path.join(relative,entry.name),target=path.join(root,'admin/csm',rel);if(entry.isDirectory()){await mkdir(target,{recursive:true});await assets(rel);continue;}
  await mkdir(path.dirname(target),{recursive:true});
  if(!/\.(html|css|js)$/.test(entry.name)){await copyFile(path.join(source,'admin',rel),target);continue;}
  let content=await readFile(path.join(source,'admin',rel),'utf8');
  if(entry.name==='shared-navigation.js')continue;
  content=content.replaceAll('/api/admin','__CONSOLIDATED_CSM_API__').replaceAll('/admin/','/admin/csm/').replaceAll('__CONSOLIDATED_CSM_API__','/api/interest/admin/csm').replaceAll('/admin/csm/shared-navigation.js','/admin/csm-navigation.js');
  content=content.replaceAll('https://hopesojourns.com/admin/csm/','/admin/ministry/').replaceAll('https://www.hopesojourns.com/admin/csm/','/admin/ministry/');
  content=content.replaceAll('https://joshbeyondborders.org/admin/csm/','/admin/ministry-finances/#partners');
  if(rel.replaceAll('\\','/')==='ledger/assets/app.js')content=content.replace(/const LOCAL_DEMO\s*=[\s\S]*?;\s*const TABLE_KEYS/,'const LOCAL_DEMO = false;\n  const TABLE_KEYS');
  if(entry.name.endsWith('.css')){content=colorize(content);const sharedNames=new Set([...paletteText.matchAll(/--([\w-]+)\s*:/g)].map(m=>m[1]));content=content.replace(/(--([\w-]+))\s*:[^;{}]+;/g,(declaration,_name,name)=>sharedNames.has(name)?'':declaration);}
  if(entry.name.endsWith('.html')){
   content=content.replace(/\s*<meta name="theme-color"[^>]+>/g,'').replace(/<script src="[^"]*(?:shared-navigation|csm-navigation)\.js[^"]*"[^>]*><\/script>/g,'').replace('<head>','<head><link rel="stylesheet" href="/styles.css">').replace('</head>','<link rel="stylesheet" href="/admin/mmt-navigation.css?v=2026-12-14.consolidated1"><script src="/admin/mmt-navigation.js?v=2026-12-14.consolidated1" defer></script><script src="/admin/csm-navigation.js?v=2026-12-14.consolidated1" defer></script></head>');
  }
  // Account changes use the one HS account authority and one login screen.
  content=content.replaceAll('/admin/csm/account/','/admin/account/').replaceAll('/admin/csm/access/','/admin/access/');
  const normalized=rel.replaceAll('\\','/');
  if(['account/index.html','access/index.html','shared-signin/index.html'].includes(normalized)){
   const target=normalized.startsWith('account/')?'/admin/account/':normalized.startsWith('access/')?'/admin/access/':'/admin/';
   content=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta http-equiv="refresh" content="0;url=${target}"><title>Shared ministry account</title><link rel="stylesheet" href="/styles.css"></head><body><main><h1>Shared ministry account</h1><p><a href="${target}">Continue to the shared account page</a></p></main></body></html>`;
  }
  await writeFile(target,content);
 }
}
await assets();
console.log('Prepared isolated CSM source, namespaced schema, and same-origin portal assets.');
