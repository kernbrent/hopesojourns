'use strict';
const M=window.HSModel,$=id=>document.getElementById(id),schema=window.HSEstimateSchema;
const tripId=new URLSearchParams(location.search).get('tripId');
let state=null,journey=null,revision=0,csrfToken='',canEdit=false,ready=false,saving=false,savedFingerprint='';
const money=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',minimumFractionDigits:2,maximumFractionDigits:2});
const fmt=x=>money.format(x/100),signed=x=>x>0?'+'+fmt(x):fmt(x);
const set=(id,v)=>{$(id).textContent=v;};
const sign=(el,v)=>{el.classList.toggle('positive',v>0);el.classList.toggle('negative',v<0);};
const inputIds=['name','payers','leaders','target','sharePct','fee','feeMode','priceMode','fixedPrice','contingency','leaderContingency','leaderDays','leaderDailyRate','overhead',...M.fields.map(([k])=>k)];
const whole=new Set(['payers','leaders','target','leaderDays']);
function store(){}
function el(tag,txt,cls){const x=document.createElement(tag);if(txt!==undefined)x.textContent=txt;if(cls)x.className=cls;return x;}
function createInputs(){
  const container=$('costFields');
  M.fields.forEach(([k,name,detail])=>{
    const row=el('div',undefined,'cost-row'),label=el('label',name);label.htmlFor=k;label.append(el('small',detail));
    const group=el('div',undefined,'field-money'),input=el('input');input.id=k;input.type='number';input.min='0';input.step='.01';input.setAttribute('aria-label',name+' per traveler');group.append(el('span','$'),input);row.append(label,group);container.append(row);
  });
}
function donations(){
  $('donations').replaceChildren();
  state.donations.forEach((d,i)=>{
    const row=el('div',undefined,'don-row'), nameLabel=el('label','Ministry'),amountLabel=el('label','Per payer'),name=el('input'),amount=el('input'),wrapper=el('div',undefined,'field-money'),remove=el('button','×','remove');
    name.type='text';name.value=d.name||'';name.placeholder='Ministry name';name.maxLength=100;amount.type='number';amount.min='0';amount.step='.01';amount.value=M.num(d.amount);
    name.addEventListener('input',()=>{d.name=name.value;remove.setAttribute('aria-label','Remove '+(d.name||'ministry'));render();});amount.addEventListener('input',()=>{d.amount=M.num(amount.value);render();});
    remove.type='button';remove.setAttribute('aria-label','Remove '+(d.name||'ministry'));remove.addEventListener('click',()=>{state.donations.splice(i,1);donations();render();});
    nameLabel.append(name);wrapper.append(el('span','$'),amount);amountLabel.append(wrapper);row.append(nameLabel,amountLabel,remove);$('donations').append(row);
  });
}
function fill(){inputIds.forEach(id=>{const input=$(id);if(input.type==='checkbox')input.checked=!!state[id];else input.value=state[id]??'';});donations();render();}
function setCount(n){if(!canEdit)return;state.payers=M.integer(n);$('payers').value=state.payers;render();}
function td(v,klass){return el('td',String(v),klass);}
function row(label,values,classes){const r=el('tr');r.append(td(label));values.forEach((v,i)=>r.append(td(v,classes?.[i])));return r;}
const cls=v=>v>0?'positive':v<0?'negative':'';
const bfmt=v=>v===null?'Not attainable':v===0?'0 needed':v+' payer'+(v===1?'':'s');
function render(){
  const c=M.calc(state),target=M.calc(state,state.target);
  const travelers=c.payers+c.leaders;
  set('priceKpi',fmt(c.price));set('priceNote',state.priceMode==='fixed'?'Fixed advertised price':'Calculated price per paying traveler');
  set('receiptKpi',fmt(c.revenue));set('receiptNote',c.payers+' paying + '+c.leaders+' leader'+(c.leaders!==1?'s':'')+' = '+travelers+' traveling');
  set('leaderKpi',fmt(c.reserve));set('leaderTravelKpi','of '+fmt(c.leaderTravel)+' (');set('leaderGapKpi',signed(c.leaderShareTravelBalance));sign($('leaderGapKpi'),c.leaderShareTravelBalance);set('leaderNote',fmt(c.leaderShare)+' per payer × '+c.payers+' paying traveler'+(c.payers===1?'':'s')+' (excludes HS fees and contingency)');
  set('hsFundingKpi',fmt(c.leaderFunding));set('hsFundingNote',fmt(c.reserve)+' leader share + '+fmt(c.operations)+' HS fees (before expenses)');
  set('profitKpi',signed(c.net));sign($('profitKpi'),c.net);set('profitNote',c.net<0?'Shortfall including leader time':c.net>0?'After trip costs, leader time and overhead':'Fully costed break-even');
  set('eligibleTotal',fmt(c.eligible));set('leaderTimeTotal',fmt(c.leaderTime));set('leaderTimeFormula',fmt(c.leaderDailyRate)+' × '+c.leaderDays+' day'+(c.leaderDays===1?'':'s')+' × '+c.leaders+' leader'+(c.leaders===1?'':'s')+' = '+fmt(c.leaderTime)+' internal cost.');set('donationTotal',fmt(c.donations));set('suggestedTotal',fmt(c.suggested));
  set('shareFormula',M.num(state.sharePct)+'% × '+fmt(c.eligible)+' = '+fmt(c.leaderShare)+' per paying traveler');
  $('feeWrapper').querySelector('span').textContent=state.feeMode==='percent'?'%':'$';
  $('fixedPriceRow').hidden=state.priceMode!=='fixed';
  $('varianceCallout').textContent=state.priceMode==='fixed'?'Difference from calculated price: '+signed(c.price-c.suggested)+' per payer. A discount reduces the amount HS keeps.':'The participant price includes your eligible travel, ministry gifts, contingency, leader share and organization fee.';
  const status=$('statusBox');status.className='status-box '+(c.net>0?'good':c.net<0?'bad':'');
  set('statusTitle',c.net>0?'Positive net contribution':c.net<0?'Projected fully costed shortfall':'Fully costed break-even');
  set('statusDetail',c.net>0?'Receipts cover trip spending, reserves, leader time and organization costs. This is a planning measure, not final accounting profit.':c.net<0?'Participant receipts do not cover all modeled costs including the value of leader time. Cash contribution before leader time is shown below.':'Total receipts equal modeled costs and reserves, including leader travel and time.');
  set('statusValue',signed(c.net));
  set('be',bfmt(c.breakEven));set('cashBE',bfmt(c.cashBreakEven));set('leaderTravelBE',bfmt(c.leaderTravelBE));set('reserveBE',bfmt(c.reserveBreakEven));set('protectedBE',bfmt(c.feeProtectedBreakEven));
  let pct=c.leaderTravel>0?100*c.leaderFunding/c.leaderTravel:100;
  set('coverageVal',Math.round(pct)+'%');$('meterFill').style.width=Math.min(100,pct)+'%';$('meter').setAttribute('aria-valuenow',Math.min(100,Math.round(pct)));
  set('coverageDetail',fmt(c.reserve)+' leader-share allocation + '+fmt(c.operations)+' organization-fee allocation = '+fmt(c.leaderFunding)+' toward '+fmt(c.leaderTravel)+' eligible leader travel. '+(c.leaderFundingBalance<0?fmt(-c.leaderFundingBalance)+' short.':c.leaderFundingBalance>0?fmt(c.leaderFundingBalance)+' remains before leader time, contingency and other overhead.':'Eligible leader travel fully covered.')+(state.priceMode==='fixed'?' Fixed-price adjustments affect actual cash and net contribution below.':''));
  set('feeIncome',fmt(c.operations));set('shareIncome',fmt(c.reserve));set('leaderExpense','−'+fmt(c.leaderCost));set('priceVariance',signed(c.priceVariance));sign($('priceVariance'),c.priceVariance);set('overheadExpense','−'+fmt(c.overhead));set('cashContribution',signed(c.cashNet));sign($('cashContribution'),c.cashNet);set('leaderTimeExpense','−'+fmt(c.leaderTime));set('netContribution',signed(c.net));sign($('netContribution'),c.net);
  const buckets=[['Eligible travel',c.eligible,'var(--forest)'],['Ministry donations',c.donations,'var(--gold)'],['Contingency',c.contingency,'var(--sage)'],['Leader travel share',c.leaderShare,'var(--info)'],['HS organization fee',c.fee,'var(--coral)']];
  $('allocationBar').replaceChildren();$('legend').replaceChildren();
  buckets.forEach(([name,val,color])=>{const div=el('div');div.style.width=(c.suggested?val/c.suggested*100:0)+'%';div.style.background=color;div.title=name+': '+fmt(val);$('allocationBar').append(div);const label=el('span');const sw=el('i',undefined,'swatch');sw.style.background=color;label.append(sw,document.createTextNode(name));$('legend').append(label)});
  const body=$('allocationRows');body.replaceChildren();
  function section(name){const r=el('tr',undefined,'group'),x=td(name);x.colSpan=3;r.append(x);body.append(r)}
  function addLine(name,value){body.append(row(name,[fmt(value),fmt(value*c.payers)]));}
  section('Travel costs');
  M.fields.forEach(([k,name])=>addLine(name,M.cents(state[k])));body.append(row('Eligible travel subtotal',[fmt(c.eligible),fmt(c.eligible*c.payers)]));addLine('Contingency',c.contingency);
  section('Ministry donations');state.donations.forEach(d=>addLine(d.name||'Unnamed ministry',M.cents(d.amount)));body.append(row('Ministry gifts subtotal',[fmt(c.donations),fmt(c.donations*c.payers)]));
  section('HS funding');addLine('HS leader travel share',c.leaderShare);addLine('HS organization fee',c.fee);
  if(state.priceMode==='fixed')body.append(row('Price adjustment',[signed(c.price-c.suggested),signed(c.priceVariance)],[cls(c.price-c.suggested),cls(c.priceVariance)]));
  $('allocationFoot').replaceChildren(row('Total traveler receipts',[fmt(c.price),fmt(c.revenue)]));
  set('payingCost',fmt(c.payingCost));set('totalLeader',fmt(c.leaderCost));set('totalTripCosts',fmt(c.tripCosts));set('totalOverhead',fmt(c.overhead));set('totalLeaderTime',fmt(c.leaderTime));set('totalCost',fmt(c.tripCosts+c.overhead+c.leaderTime));
  set('currentHeading','Current: '+c.payers);set('targetHeading','Expected: '+target.payers);
  $('compareRows').replaceChildren();
  [['Gross receipts','revenue'],['Direct participant costs','payingCost'],['Ministry gifts','donations'],['Leader travel share','reserve'],['HS organization fees','operations'],['Total trip costs + reserves','tripCosts'],['Leader time (internal)','leaderTime'],['Cash before leader time','cashNet'],['Net HS contribution','net']].forEach(([label,k])=>{
    let a=c[k],b=target[k]; if(k==='donations'){a*=c.payers;b*=target.payers}
    $('compareRows').append(row(label,[fmt(a),fmt(b),signed(b-a)],[k==='net'?cls(a):'',k==='net'?cls(b):'',k==='net'?cls(b-a):'']));
  });
  $('scenarioRows').replaceChildren();
  M.scenarioCounts(state).forEach(n=>{
    const v=M.calc(state,n),r=row(n,[fmt(v.revenue),signed(v.leaderFundingBalance),signed(v.net)],[undefined,cls(v.leaderFundingBalance),cls(v.net)]);
    r.dataset.count=n;r.tabIndex=0;r.setAttribute('aria-label','Model '+n+' paying travelers, net '+fmt(v.net));if(n===c.payers)r.classList.add('current');
    const last=el('td'),badge=el('span',M.scenarioStatus(v),'status-pill '+(v.net>0?'good':v.net===0?'even':''));last.append(badge);r.append(last);
    r.addEventListener('click',()=>setCount(n));r.addEventListener('keydown',ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();setCount(n)}});$('scenarioRows').append(r)
  });
  document.querySelectorAll('.chip[data-count]').forEach(b=>b.classList.toggle('active',Number(b.dataset.count)===c.payers));
  store();
}
function blank(){
 const d=M.defaults();d.name=journey.title.slice(0,100);d.payers=journey.payingTravelerCount;d.target=d.payers;d.leaders=1;d.donations=[{name:'',amount:0}];d.fee=0;d.contingency=0;d.fixedPrice=0;d.leaderDays=0;d.leaderDailyRate=0;M.fields.forEach(([k])=>d[k]=0);return d;
}
function csvCell(v){let s=String(v??'');if(/^[=+@-]/.test(s)&&typeof v!=='number')s="'"+s;return '"'+s.replace(/"/g,'""')+'"'}
function exportCSV(){
 const c=M.calc(state),t=M.calc(state,state.target),r=[['Hope Sojourns Journey Estimator',state.name],['Current paying travelers',c.payers,'Leaders',c.leaders,'Expected paying travelers',t.payers],['Bucket','Per paying traveler (USD)','Current group (USD)','Expected (USD)']];
 const toUSD=x=>Number((x/100).toFixed(2));
 function line(n,x){r.push([n,toUSD(x),toUSD(x*c.payers),toUSD(x*t.payers)])}
 M.fields.forEach(([k,n])=>line(n,M.cents(state[k])));line('Contingency',c.contingency);state.donations.forEach(d=>line('Donation: '+(d.name||'Unnamed ministry'),M.cents(d.amount)));line('Leader share',c.leaderShare);line('Organization fee',c.fee);line('Price adjustment',c.price-c.suggested);line('Total receipts',c.price);
 r.push([],['Financial summary','Current','Expected'],['Direct paying traveler costs',toUSD(c.payingCost),toUSD(t.payingCost)],['Leader costs',toUSD(c.leaderCost),toUSD(t.leaderCost)],['Total modeled trip costs',toUSD(c.tripCosts),toUSD(t.tripCosts)],['Additional organization costs',toUSD(c.overhead),toUSD(t.overhead)],['Leader days per leader',c.leaderDays],['Leader cost per day',toUSD(c.leaderDailyRate)],['Leader time (internal)',toUSD(c.leaderTime),toUSD(t.leaderTime)],['Cash contribution before leader time',toUSD(c.cashNet),toUSD(t.cashNet)],['Net HS contribution',toUSD(c.net),toUSD(t.net)],['Leader share + fee balance vs eligible travel',toUSD(c.leaderFundingBalance),toUSD(t.leaderFundingBalance)],['Leader share balance',toUSD(c.leaderBalance),toUSD(t.leaderBalance)],['Fully costed break-even payers',c.breakEven??'Not attainable'],['Cash break-even before leader time',c.cashBreakEven??'Not attainable'],['Leader travel break-even (share + fee)',c.leaderTravelBE??'Not attainable'],['Leader share only break-even',c.reserveBreakEven??'Not attainable'],['Full fee protected break-even (before overhead)',c.feeProtectedBreakEven??'Not attainable'],['Assumptions','Same per-person travel costs across all payers and leaders. Donations per paying traveler only. Not accounting profit.']);
 if($('includeScenarios').checked){
   r.push([],['Traveler-count scenarios'],['Paying travelers','Receipts','Share + fee vs. leader travel','Net HS contribution','Status']);
   M.scenarioCounts(state).forEach(n=>{const x=M.calc(state,n);r.push([n,toUSD(x.revenue),toUSD(x.leaderFundingBalance),toUSD(x.net),M.scenarioStatus(x)])});
 }
 const blob=new Blob(['\uFEFF'+r.map(x=>x.map(csvCell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'});const a=el('a');a.href=URL.createObjectURL(blob);a.download=(state.name||'journey').replace(/[^a-z0-9]+/gi,'-')+'-estimator.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
function wireEditor(){
createInputs();
$('includeScenarios').checked=false;
inputIds.forEach(id=>{$(id).addEventListener('input',()=>{const e=$(id);state[id]=e.type==='checkbox'?e.checked:e.type==='number'?(whole.has(id)?M.integer(e.value):M.num(e.value)):e.value;render()});});
document.querySelectorAll('[data-step]').forEach(b=>b.addEventListener('click',()=>setCount(M.integer(state.payers)+Number(b.dataset.step))));
document.querySelectorAll('.chip[data-count]').forEach(b=>b.addEventListener('click',()=>setCount(+b.dataset.count)));
$('targetBtn').addEventListener('click',()=>setCount(state.target));
$('addDonation').addEventListener('click',()=>{state.donations.push({name:'',amount:0});donations();render();$('donations').lastElementChild.querySelector('input').focus()});
$('reset').addEventListener('click',()=>{if(confirm('Clear all estimate amounts and start another journey?')){state=blank();fill()}});
$('exportWord').addEventListener('click',async()=>{
 const btn=$('exportWord');btn.disabled=true;btn.textContent='Preparing Word…';
 try{
   const response=await fetch('/assets/hope-sojourns-logo.png',{credentials:'same-origin'});if(!response.ok)throw new Error('Logo not available');
   const logo=new Uint8Array(await response.arrayBuffer());
   const bytes=window.HSWord.create(state,logo,new Date(),$('includeScenarios').checked);
   const blob=new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'}),a=el('a');
   a.href=URL.createObjectURL(blob);a.download=window.HSWord.filename(state);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
 }catch(e){alert('The Word document could not be prepared. Please refresh and try again.');}
 finally{btn.disabled=false;btn.textContent='Export Word';}
});
$('export').addEventListener('click',exportCSV);$('print').addEventListener('click',()=>window.print());
$('saveEstimate').addEventListener('click',saveEstimate);
$('exportEstimate').addEventListener('click',downloadEstimate);
$('importEstimate').addEventListener('click',()=>$('estimateFile').click());
$('estimateFile').addEventListener('change',importEstimate);
fill();
if(!canEdit){document.querySelectorAll('#estimateApp input:not(#includeScenarios),#estimateApp select,#estimateApp .chip,#estimateApp [data-step],#estimateApp .remove,#addDonation,#reset,#saveEstimate,#importEstimate').forEach(e=>e.disabled=true);document.querySelectorAll('#scenarioRows tr').forEach(e=>{e.tabIndex=-1;e.style.cursor='default';});}
}
function status(message,error=false){$('estimateStatus').textContent=message;$('estimateStatus').dataset.error=String(error)}
function fingerprint(){try{return JSON.stringify(schema.normalize(state))}catch{return JSON.stringify(state)}}
function dirty(){return ready&&canEdit&&fingerprint()!==savedFingerprint}
window.addEventListener('beforeunload',event=>{if(dirty()||saving){event.preventDefault();event.returnValue='';}});
async function api(path,options={}){
 const response=await fetch('/api/interest'+path,{credentials:'same-origin',cache:'no-store',...options,headers:{Accept:'application/json',...(options.body?{'Content-Type':'application/json','X-CSRF-Token':csrfToken}:{}),...(options.headers||{})}});
 let result={};try{result=await response.json()}catch{}
 if(!response.ok){const error=new Error(result.error||'The portal request could not be completed.');error.code=result.code;error.status=response.status;throw error;}
 return result;
}
const endpoint=()=>'/admin/trips/'+encodeURIComponent(tripId)+'/estimate';
async function bootstrap(){
 if(!/^[0-9a-f-]{36}$/i.test(tripId||'')){ $('estimateLoading').textContent='Select a journey from its Budget & funding tab to open the estimate.';return;}
 try{
   const session=await api('/admin/session');csrfToken=session.csrfToken;
   const result=await api(endpoint());journey=result.trip;revision=result.revision;canEdit=result.canEdit===true;
   state=result.estimate?schema.normalize(result.estimate):blank();
   savedFingerprint=fingerprint();
   $('selectedJourney').textContent='Selected journey: '+journey.title;
   $('backToBudget').href='/admin/trips/?trip='+encodeURIComponent(tripId)+'&view=budget';
   wireEditor();ready=true;$('estimateLoading').hidden=true;$('estimateApp').hidden=false;
   status(revision?'Saved estimate • revision '+revision+' • '+new Date(result.updatedAt).toLocaleString()+(canEdit?'':' • Read-only access'):canEdit?'New estimate. Enter or import values, then select Save estimate.':'No planning estimate has been saved for this journey.');
 }catch(e){$('estimateLoading').textContent=e.status===401?'Sign in to HS MMT and open a journey to view its estimate.':e.message;}
}
async function saveEstimate(){
 if(!ready||!canEdit||saving)return;
 let estimate;try{estimate=schema.normalize(state)}catch(e){status(e.message,true);return}
 saving=true;$('saveEstimate').disabled=true;status('Saving estimate for '+journey.title+'…');
 const fingerprint=JSON.stringify(estimate);
 try{
  const result=await api(endpoint(),{method:'PUT',body:JSON.stringify({schema:schema.id,estimate,revision})});
  revision=result.revision;savedFingerprint=fingerprint;
  status('Saved to '+journey.title+' • revision '+revision+(dirty()?' • Additional edits have not been saved.':''));
 }catch(e){status(e.code==='ESTIMATE_CONFLICT'?'Another estimate revision was saved. Export your unsaved JSON before refreshing and review the newer version.':e.message,true);}
 finally{saving=false;$('saveEstimate').disabled=!canEdit}
}
function downloadEstimate(){
 try{const estimate=schema.normalize(state);const blob=new Blob([JSON.stringify({schema:schema.id,exportedAt:new Date().toISOString(),estimate},null,2)],{type:'application/json'});const a=el('a');a.href=URL.createObjectURL(blob);a.download=(estimate.name||'journey').replace(/[^a-z0-9]+/gi,'-')+'-estimate.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}
 catch(e){status(e.message,true);}
}
async function importEstimate(){
 const file=$('estimateFile').files[0];$('estimateFile').value='';
 if(!canEdit||!file)return;
 try{
   if(file.size>48*1024)throw Error('Estimate JSON is larger than 48 KB.');
   const data=JSON.parse(await file.text());if(data.schema!==schema.id)throw Error('Choose a Hope Sojourns journey estimate JSON file (v1).');
   const candidate=schema.normalize(data.estimate);
   if(dirty()&&!confirm('Replace your current unsaved estimate values?'))return;
   state=candidate;fill();status('Imported estimate. Review these amounts for '+journey.title+' before selecting Save estimate. Nothing has been saved.');
 }catch(e){status('Could not import: '+e.message,true);}
}
bootstrap();
