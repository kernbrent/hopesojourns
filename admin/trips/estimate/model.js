(function(root){
  'use strict';
  const fields=[
    ['airfare','Airfare','Round-trip flight'],
    ['food','Food','Meals per traveler, entire trip'],
    ['lodging','Lodging','All nights per traveler'],
    ['transportation','Transportation','In-country ground transportation'],
    ['excursions','Excursions','Cultural activities and entry tickets'],
    ['visas','Visas','Entry or visa fees'],
    ['insurance','Travel insurance','Per traveler coverage'],
    ['usGround','US-based ground transportation','Home airport transportation'],
    ['parking','Parking','Per traveler / allocated parking']
  ];
  const defaults=()=>({name:'Mexico City — planning example',payers:2,leaders:1,target:10,sharePct:10,fee:300,feeMode:'fixed',priceMode:'suggested',fixedPrice:1500,contingency:10,leaderContingency:true,leaderDays:6,leaderDailyRate:0,overhead:0,airfare:500,food:0,lodging:300,transportation:0,excursions:100,visas:0,insurance:0,usGround:0,parking:0,donations:[{name:"God’s Kitchen",amount:200},{name:"Metro Relief",amount:0}]});
  const num=x=>Number.isFinite(Number(x))?Math.max(0,Number(x)):0;
  const cents=x=>Math.round(num(x)*100);
  const integer=x=>Math.floor(num(x));
  function calc(s,n=s.payers){
    const payers=integer(n),leaders=integer(s.leaders);
    const eligible=fields.reduce((v,[k])=>v+cents(s[k]),0);
    const donations=(s.donations||[]).reduce((v,d)=>v+cents(d.amount),0);
    const contingency=cents(s.contingency);
    const direct=eligible+donations+contingency;
    const leaderShare=Math.round(eligible*num(s.sharePct)/100);
    const fee=s.feeMode==='percent'?Math.round(eligible*num(s.fee)/100):cents(s.fee);
    const suggested=direct+leaderShare+fee;
    const price=s.priceMode==='fixed'?cents(s.fixedPrice):suggested;
    const revenue=price*payers;
    const operations=fee*payers;
    const reserve=leaderShare*payers;
    const leaderTravel=eligible*leaders;
    const leaderCost=leaderTravel+(s.leaderContingency?contingency*leaders:0);
    const leaderDays=num(s.leaderDays);
    const leaderDailyRate=cents(s.leaderDailyRate);
    const leaderTime=Math.round(leaderDailyRate*leaderDays*leaders);
    const leaderFunding=reserve+operations;
    const leaderFundingBalance=leaderFunding-leaderTravel;
    const priceVariance=(price-suggested)*payers;
    const payingCost=direct*payers;
    const overhead=cents(s.overhead);
    const tripCosts=payingCost+leaderCost;
    const cashNet=revenue-tripCosts-overhead;
    const net=cashNet-leaderTime;
    const leaderShareTravelBalance=reserve-leaderTravel;
    const leaderBalance=reserve-leaderCost;
    const protectedNet=net-operations;
    const netBeforeOverhead=revenue-tripCosts;
    const availablePerPayer=price-direct;
    const afterFeePerPayer=availablePerPayer-fee;
    function threshold(contribution,cost) {
      if(cost<=0)return contribution>=0?0:null;
      return contribution>0?Math.ceil(cost/contribution):null;
    }
    return {payers,leaders,eligible,donations,contingency,direct,leaderShare,fee,suggested,price,revenue,operations,reserve,leaderTravel,leaderCost,leaderDays,leaderDailyRate,leaderTime,leaderFunding,leaderFundingBalance,priceVariance,payingCost,overhead,tripCosts,cashNet,net,leaderShareTravelBalance,leaderBalance,protectedNet,netBeforeOverhead,availablePerPayer,afterFeePerPayer,breakEven:threshold(availablePerPayer,leaderCost+overhead+leaderTime),cashBreakEven:threshold(availablePerPayer,leaderCost+overhead),leaderTravelBE:threshold(leaderShare+fee,leaderTravel),reserveBreakEven:threshold(leaderShare,leaderCost),feeProtectedBreakEven:threshold(afterFeePerPayer,leaderCost),profitAt:availablePerPayer>0?Math.floor((leaderCost+overhead+leaderTime)/availablePerPayer)+1:null};
  }
  function scenarioCounts(state){
    const c=calc(state),t=calc(state,state.target);
    const points=new Set(Array.from({length:21},(_,i)=>i));
    [c.payers,t.payers,c.breakEven,c.cashBreakEven,c.leaderTravelBE,c.reserveBreakEven,c.feeProtectedBreakEven,c.profitAt].filter(x=>x!==null&&x>=0).forEach(x=>{points.add(x);if(x>20)points.add(x-1)});
    return Array.from(points).sort((a,b)=>a-b);
  }
  function scenarioStatus(c){return c.net<0?'Subsidy':c.net>0?'Positive':'Even';}
  const api={fields,defaults,calc,num,cents,integer,scenarioCounts,scenarioStatus};
  if(typeof module!=='undefined')module.exports=api;
  else root.HSModel=api;
})(typeof window!=='undefined'?window:globalThis);
