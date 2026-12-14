const assert=require('node:assert/strict'),fs=require('node:fs/promises'),crypto=require('node:crypto');
const origins=['https://hopesojourns.com','https://www.hopesojourns.com'];
const verification=Date.now();
const hash=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
(async()=>{
 for(const origin of origins){
 for(const file of ['admin/ministry-finances/index.html','admin/ministry-finances/finances.js','admin/ministry-finances/finances.css','admin/mmt-navigation.js','admin/mmt-navigation.css','admin/csm-navigation.js','admin/csm/index.html','admin/csm/ledger/assets/app.js','admin/csm/personal-gifts/personal-gifts.js']){
  const url=file.endsWith('index.html')?file.slice(0,-10):file;
  const response=await fetch(origin+'/'+url+'?verify='+verification,{cache:'no-store'});assert.equal(response.status,200,file);
  const remote=Buffer.from(await response.arrayBuffer()),local=await fs.readFile('site-dist/'+file);assert.equal(hash(remote),hash(local),file+' differs from the validated artifact');
 }
 const health=await fetch(origin+'/api/interest/health',{cache:'no-store'});assert.equal(health.status,200);assert.equal((await health.json()).environment,'production');
 for(const route of ['/api/interest/admin/ministry-finances','/api/interest/admin/csm/session','/api/interest/admin/user-guide','/api/interest/admin/developer-guide']){const response=await fetch(origin+route,{cache:'no-store'});assert.equal(response.status,401,route);}
 const internal=await fetch(origin+'/api/interest/authorize',{cache:'no-store'});assert.equal(internal.status,404);
 }
 const redirect=await fetch('https://christiansteps.net/admin/',{redirect:'manual'});assert.equal(redirect.status,302);assert.equal(redirect.headers.get('location'),'https://hopesojourns.com/admin/csm/');
 const local=await fetch('http://localhost:4196/admin/ministry-finances/',{cache:'no-store'});assert.equal(local.status,200);
 console.log('Verified both production hosts, exact deployed assets, production Worker health, protected finance/CSM/guide routes, private identity boundary, legacy CSM redirect, and live localhost preview.');
})().catch(error=>{console.error(error);process.exitCode=1;});
