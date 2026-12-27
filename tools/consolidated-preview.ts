import {createServer} from 'node:http';
import {readFileSync,statSync,mkdirSync} from 'node:fs';
import path from 'node:path';
import {ministryFixture} from '../cloudflare/interest-worker/test/ministry-fixture';
import worker from '../cloudflare/interest-worker/src/index';
import csm from '../cloudflare/csm-test-worker/index';
import {consolidatedIdentity} from '../cloudflare/interest-worker/src/consolidated-portal';
const root=process.cwd(),port=4196;mkdirSync('.tmp',{recursive:true});
const f=await ministryFixture(undefined,{databasePath:path.join(root,'.tmp/consolidated-preview-v2.sqlite')});
const env={...f.env,ENVIRONMENT:process.env.CONSOLIDATED_PREVIEW_ENV==='production'?'production':'test',CONSOLIDATED_PORTAL:'enabled',ALLOWED_ORIGINS:`http://localhost:${port},http://127.0.0.1:${port}`,ADMIN_PASSWORD:'LocalReviewOnly!123',ADMIN_SESSION_SECRET:'local-review-only-secret-at-least-thirty-two-characters'} as any;
env.CSM_CONSOLIDATED={fetch:(request:Request)=>csm.fetch(request,{ENVIRONMENT:'test',SHARED_SIGNIN:'enabled',TEST_DB:f.env.DB,LEDGER_ATTACHMENTS:f.env.RECEIPTS,ALLOWED_ORIGINS:env.ALLOWED_ORIGINS,IDENTITY:{fetch:(r:Request)=>consolidatedIdentity(r,env)}} as any)};
globalThis.fetch=async()=>{throw Error('External requests are disabled in local review.');};
const mime:Record<string,string>={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.docx':'application/vnd.openxmlformats-officedocument.wordprocessingml.document','.woff2':'font/woff2'};
createServer(async(req,res)=>{try{
 const url=new URL(req.url||'/',`http://${req.headers.host||'localhost:'+port}`);res.setHeader('Cache-Control','no-store');
 if(url.pathname.startsWith('/api/interest/')){
  const chunks:Buffer[]=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>1000000){res.writeHead(413);res.end();return;}chunks.push(chunk);}
  const headers=new Headers();for(const [key,value] of Object.entries(req.headers))if(value&&key!=='host')headers.set(key,Array.isArray(value)?value.join(','):value);
  headers.set('cookie','hs_admin_session='+f.token);headers.set('origin',headers.get('origin')||`http://localhost:${port}`);
  const r=await worker.fetch(new Request(url,{method:req.method,headers,...(['GET','HEAD'].includes(req.method||'GET')?{}:{body:Buffer.concat(chunks)})}) as any,env);
  res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()));return;
 }
 if(!['GET','HEAD'].includes(req.method||'GET')){res.writeHead(405);res.end();return;}
 let relative=decodeURIComponent(url.pathname).replace(/^\//,'')||'admin/ministry-finances/index.html';if(!/^(admin|assets)\//.test(relative)&&!['styles.css','phone-ui.js'].includes(relative))throw Error('Not a preview asset');
 let file=path.resolve(root,relative);if(path.relative(root,file).startsWith('..'))throw Error('Invalid path');if(statSync(file).isDirectory())file=path.join(file,'index.html');if(!mime[path.extname(file)])throw Error('Unknown type');
 res.writeHead(200,{'Content-Type':mime[path.extname(file)]});res.end(req.method==='HEAD'?undefined:readFileSync(file));
 }catch(error){console.error(error);res.writeHead(404);res.end('Local review route unavailable.');}}).listen(port,'127.0.0.1',()=>console.log(`Consolidated local review: http://localhost:${port}/admin/ministry-finances/`));
