/* Portable validation for imported estimates; Worker repeats these checks before saving. */
(function(root){
 'use strict';
 const id='hs-journey-estimate/v1';
 const moneyFields=['fee','fixedPrice','contingency','leaderDailyRate','overhead','airfare','food','lodging','transportation','excursions','visas','insurance','usGround','parking'];
 const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 function number(x,field,max,integer=false){if(typeof x!=='number'||!Number.isFinite(x)||x<0||x>max||(integer&&!Number.isInteger(x)))throw Error(field+' must be between 0 and '+max+(integer?' (a whole number).':'.'));return x;}
 function label(x,field,required=false){if(typeof x!=='string'||x.length>100||/[\u0000-\u001f\u007f]/.test(x)||(required&&!x.trim()))throw Error(field+' must use '+(required?'1 to ':'up to ')+'100 printable characters.');return x;}
 function normalize(input){
  if(!record(input))throw Error('The estimate must contain an object.');
  if(!['fixed','percent'].includes(input.feeMode)||!['fixed','suggested'].includes(input.priceMode)||typeof input.leaderContingency!=='boolean')throw Error('The fee, price or contingency setting is invalid.');
  const result={name:label(input.name,'Estimate name',true),payers:number(input.payers,'Paying travelers',10000,true),leaders:number(input.leaders,'Non-paying leaders',10000,true),target:number(input.target,'Expected travelers',10000,true),sharePct:number(input.sharePct,'Leader share percent',1000),feeMode:input.feeMode,priceMode:input.priceMode,leaderContingency:input.leaderContingency,leaderDays:number(input.leaderDays,'Leader days',366,true)};
  moneyFields.forEach(k=>{result[k]=number(input[k],k,k==='fee'&&input.feeMode==='percent'?1000:1000000)});
  if(!Array.isArray(input.donations)||input.donations.length>100)throw Error('Enter no more than 100 ministry gifts.');
  result.donations=input.donations.map(d=>{if(!record(d))throw Error('Ministry gifts must be named amounts.');return {name:label(d.name,'Ministry name'),amount:number(d.amount,'Ministry gift',1000000)}});
  return result;
 }
 root.HSEstimateSchema={id,normalize};
})(typeof window!=='undefined'?window:globalThis);
