import {WorkerEntrypoint} from 'cloudflare:workers';
import csm from '../csm-test-worker/vendor/index';
import {namespacedDatabase} from '../csm-test-worker/namespace';
type ProductionEnv=Env&{CONSOLIDATED_DB:D1Database;CONSOLIDATED_DATABASE:string;CUTOVER_MAINTENANCE:string;CONSOLIDATED_IDENTITY:Fetcher};
function databaseEnvironment(env:ProductionEnv):Env {return env.CONSOLIDATED_DATABASE==='enabled'?{...env,DB:namespacedDatabase(env.CONSOLIDATED_DB,'migrations'),LEDGER_DB:namespacedDatabase(env.CONSOLIDATED_DB,'ledger-migrations')}:env;}
function maintenance(env:ProductionEnv){return env.CUTOVER_MAINTENANCE==='enabled'?Response.json({error:'The ministry portal is being updated. Please try again shortly.'},{status:503,headers:{'Retry-After':'60','Cache-Control':'no-store'}}):null;}
// The original CSM API and the consolidated portal write to the same production
// tables. Existing CSM credentials, provider bindings and attachments are retained.
export default {async fetch(request:Request,env:ProductionEnv){
 const paused=maintenance(env);if(paused)return paused;
 const url=new URL(request.url);
 if(/^\/admin(?:\/|$)/.test(url.pathname)) {url.host='hopesojourns.com';url.pathname=url.pathname.replace(/^\/admin/,'/admin/csm');return Response.redirect(url.href,302);}
 return csm.fetch(request,databaseEnvironment(env));
}};
// This authority can only be selected by a private service binding, never by
// request headers, cookies, a public URL or a caller-supplied portal parameter.
export class ConsolidatedCsm extends WorkerEntrypoint<ProductionEnv>{async fetch(request:Request){
 const paused=maintenance(this.env);if(paused)return paused;
 return csm.fetch(request,{...databaseEnvironment(this.env),IDENTITY:this.env.CONSOLIDATED_IDENTITY} as Env);
}}
