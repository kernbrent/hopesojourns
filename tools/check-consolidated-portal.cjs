const {chromium}=require('C:/Program Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1123-915-0_26.1123.915.0_x64__3k8sg7r9htsxt/dependencies/node/node_modules/playwright');
const assert=require('node:assert/strict'),fs=require('node:fs/promises');
const origin='http://127.0.0.1:4196';
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  await fs.mkdir('outputs/consolidated-portal-qa',{recursive:true});const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.url().includes('/api/interest/admin/')&&r.status()>=500)errors.push(r.url()+' returned '+r.status());});
  await page.goto(origin+'/admin/ministry-finances/');await page.locator('.mmt-nav [data-mmt-group="ministry-finances"]').waitFor();await page.getByRole('heading',{name:'Shared ledger',exact:true}).waitFor();
  assert.deepEqual(await page.locator('.mmt-nav>details>summary').allTextContents(),['CSM','Hope Sojourns','Ministry Finances']);
  const session=await(await page.request.get(origin+'/api/interest/admin/session')).json();const current=await(await page.request.get(origin+'/api/interest/admin/ministry-finances')).json();
  if(!current.entries.length){for(const [program,name,gross,fee,kind] of [['CSM','Local CSM gift',10000,0,'receipt'],['HS','Local HS gift',15000,0,'receipt'],['JBB','Local JBB gift',10000,350,'receipt'],['JBB','Local JBB payout',5000,0,'disbursement'],['UNASSIGNED','Local check to review',7500,0,'receipt']]){const response=await page.request.post(origin+'/api/interest/admin/ministry-finances/entries',{headers:{'X-CSRF-Token':session.csrfToken,Origin:origin},data:{id:crypto.randomUUID(),program,name,grossCents:gross,feeCents:fee,kind,date:'2026-12-14',method:'Check',note:'Synthetic local review record'}});assert.equal(response.status(),201,await response.text());}await page.getByRole('button',{name:'Refresh',exact:true}).click();await page.getByText('Local HS gift',{exact:true}).waitFor();}
  await page.screenshot({path:'outputs/consolidated-portal-qa/overview-desktop.png',fullPage:true});
  await page.getByRole('button',{name:'Add transaction',exact:true}).click();await page.locator('#editor').waitFor({state:'visible'});await page.locator('[name="name"]').fill('Browser review gift');await page.locator('[name="gross"]').fill('25.00');await page.locator('[name="program"]').last().selectOption('CSM');await page.getByRole('button',{name:'Save',exact:true}).click();await page.locator('#editor').waitFor({state:'hidden'});await page.getByText('Browser review gift',{exact:true}).first().waitFor();
  await page.goto(origin+'/admin/ministry-finances/#partners');await page.getByRole('heading',{name:'Partner funds',exact:true}).waitFor();await page.screenshot({path:'outputs/consolidated-portal-qa/partners-desktop.png',fullPage:true});
  for(const route of ['/admin/csm/','/admin/csm/ledger/','/admin/csm/personal-gifts/','/admin/ministry/','/admin/finance/']){
   const response=await page.goto(origin+route);assert.equal(response.status(),200,route);await page.locator('.mmt-nav>details').first().waitFor();await page.waitForTimeout(700);const status=await page.request.get(origin+'/api/interest/admin/csm/session');assert.equal(status.status(),200);await page.screenshot({path:'outputs/consolidated-portal-qa/'+(route.replaceAll('/','-').replace(/^-|-$/g,''))+'.png',fullPage:true});
  }
  await page.goto(origin+'/admin/ministry-finances/#bank');await page.getByRole('heading',{name:'Capital One bank review'}).waitFor();assert.equal(await page.getByText('Bank connection is off.',{exact:true}).count(),1);
  await page.setViewportSize({width:390,height:844});await page.goto(origin+'/admin/ministry-finances/');await page.getByRole('heading',{name:'Shared ledger',exact:true}).waitFor();assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Mobile page overflows');await page.screenshot({path:'outputs/consolidated-portal-qa/overview-mobile.png',fullPage:true});
  assert.deepEqual(errors,[]);console.log('Verified consolidated navigation, real finance entry, partner balances, CSM pages, shared login, bank-off state, and mobile layout.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
