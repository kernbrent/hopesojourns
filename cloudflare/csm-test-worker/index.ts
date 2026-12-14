import csm from './vendor/index';
import {namespacedDatabase} from './namespace';
// No production configuration or payment-provider credentials are attached here.
// These are the original CSM handlers, using test-only namespaces in HS test D1.
export default {
 async fetch(request:Request,env:Env&{ENVIRONMENT:string;TEST_DB:D1Database}):Promise<Response>{
  if(env.ENVIRONMENT!=='test')return new Response('This service is restricted to the consolidated test portal.',{status:503});
  const path=new URL(request.url).pathname;
  if(/^\/api\/admin\/(?:paypal\/sync|distribution\/send|bank-transfers)(?:\/|$)/.test(path))return Response.json({error:'Live payment imports and ministry deliveries are disabled in this test portal. Use Ministry Finances to import test records.',code:'TEST_PROVIDER_DISABLED'},{status:409,headers:{'Cache-Control':'no-store'}});
  return csm.fetch(request,{...env,DB:namespacedDatabase(env.TEST_DB,'migrations'),LEDGER_DB:namespacedDatabase(env.TEST_DB,'ledger-migrations')});
 }
};
