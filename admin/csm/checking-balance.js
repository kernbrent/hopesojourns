(function(global){
  'use strict';
  global.initializeCheckingBalance=function({api,canEdit}){
    const byId=id=>document.getElementById(id),form=byId('checking-form'),dialog=byId('checking-dialog');
    const money=cents=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(cents/100);
    let snapshot=null,id,revision=0,busy=false,requestVersion=0;
    const cents=name=>Math.round(Number(form.elements[name].value||0)*100);
    function remainder(){const value=cents('total')-cents('csm')-cents('hs')-cents('other');byId('checking-form-remainder').textContent=value<0?'Allocations exceed the bank balance by '+money(-value):'Not yet allocated: '+money(value);return value;}
    function render(result){
      snapshot=result.snapshot;
      const values=snapshot?{total:snapshot.total_cents,csm:snapshot.csm_cents,hs:snapshot.hs_cents,other:snapshot.other_cents,unallocated:snapshot.total_cents-snapshot.csm_cents-snapshot.hs_cents-snapshot.other_cents}:null;
      for(const name of ['total','csm','hs','other','unallocated'])byId('checking-'+name).textContent=values?money(values[name]):'—';
      byId('checking-status').textContent=snapshot?'Reconciled as of '+snapshot.as_of_date+'. Update after reconciling later bank activity.':'No checking balance has been entered. Set the opening balance when you are ready.';
      byId('checking-edit').textContent=snapshot?'Update balance & allocations':'Set opening balance';
      byId('checking-edit').disabled=!canEdit();
      byId('checking-history').replaceChildren(...(result.history||[]).map(row=>{const li=document.createElement('li');li.textContent=`As of ${row.as_of_date}: ${money(row.total_cents)} total · CSM ${money(row.csm_cents)} · HS ${money(row.hs_cents)} · Other ${money(row.other_cents)} · Unallocated ${money(row.total_cents-row.csm_cents-row.hs_cents-row.other_cents)}${row.note?' · '+row.note:''}`;return li;}));
    }
    async function load(){
      const version=++requestVersion;
      try{const result=await api('/settings/checking-balance');if(version===requestVersion)render(result);return result;}
      catch(error){if(version===requestVersion){snapshot=null;for(const name of ['total','csm','hs','other','unallocated'])byId('checking-'+name).textContent='—';byId('checking-status').textContent='Checking balance unavailable. Refresh the dashboard before entering a balance.';byId('checking-edit').disabled=true;}throw error;}
    }
    byId('checking-edit').addEventListener('click',()=>{
      if(!canEdit())return;
      form.reset();id=crypto.randomUUID();revision=snapshot?.revision||0;
      form.elements.asOfDate.value=snapshot?.as_of_date||new Intl.DateTimeFormat('en-CA',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
      for(const [name,column] of [['total','total_cents'],['csm','csm_cents'],['hs','hs_cents'],['other','other_cents']])form.elements[name].value=snapshot?(snapshot[column]/100).toFixed(2):'';
      form.elements.note.value='';byId('checking-message').textContent='';byId('checking-form-remainder').textContent='';
      dialog.showModal();form.elements.total.focus();
    });
    form.addEventListener('input',remainder);
    byId('checking-remainder').addEventListener('click',()=>{if(!form.elements.total.value){byId('checking-message').textContent='Enter the total bank balance first.';return;}const value=cents('total')-cents('hs')-cents('other');if(value<0){byId('checking-message').textContent='The other allocations exceed the bank balance.';return;}form.elements.csm.value=(value/100).toFixed(2);remainder();});
    byId('checking-close').addEventListener('click',()=>{if(!busy)dialog.close();});
    dialog.addEventListener('cancel',event=>{if(busy)event.preventDefault();});
    form.addEventListener('submit',async event=>{
      event.preventDefault();if(busy||!canEdit()||!form.reportValidity())return;
      if(remainder()<0){byId('checking-message').textContent='Reduce the allocations to fit the shared bank balance.';return;}
      busy=true;byId('checking-save').disabled=true;byId('checking-close').disabled=true;byId('checking-message').textContent='Saving balance…';
      const body={id,revision,asOfDate:form.elements.asOfDate.value,totalCents:cents('total'),csmCents:cents('csm'),hsCents:cents('hs'),otherCents:cents('other'),note:form.elements.note.value,confirmed:form.elements.confirmed.checked};
      form.querySelectorAll('input,textarea,button').forEach(element=>{element.disabled=true;});
      try{const result=await api('/settings/checking-balance',{method:'POST',body});++requestVersion;render(result);dialog.close();}
      catch(error){byId('checking-message').textContent=error.message;}
      finally{busy=false;form.querySelectorAll('input,textarea,button').forEach(element=>{element.disabled=false;});byId('checking-close').disabled=false;}
    });
    return {load};
  };
})(window);
