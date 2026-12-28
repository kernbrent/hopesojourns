(function(root){
'use strict';
const M=typeof module!=='undefined'?require('./model.js'):root.HSModel;
const esc=v=>String(v??'').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
const fmt=c=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(c/100);
const FOREST='275D4D',INK='19322B',GOLD='D99B42',WASH='EDF5F1',PALE='FFF8E9',RED='8F3030';
const W='http://schemas.openxmlformats.org/wordprocessingml/2006/main',R='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const xml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const enc=new TextEncoder();
function p(t,opt={}){
  const pr=[opt.style?'<w:pStyle w:val="'+opt.style+'"/>':'',opt.align?'<w:jc w:val="'+opt.align+'"/>':'',opt.keep?'<w:keepNext/>':'',opt.breakBefore?'<w:pageBreakBefore/>':'',opt.space!==undefined?'<w:spacing w:after="'+opt.space+'" w:before="0"/>':''].join('');
  const rp=[opt.bold?'<w:b/>':'',opt.color?'<w:color w:val="'+opt.color+'"/>':'',opt.size?'<w:sz w:val="'+opt.size+'"/>':''].join('');
  return '<w:p>'+(pr?'<w:pPr>'+pr+'</w:pPr>':'')+'<w:r>'+(rp?'<w:rPr>'+rp+'</w:rPr>':'')+'<w:t xml:space="preserve">'+esc(t)+'</w:t></w:r></w:p>';
}
function picture(){
 const cx=1920240, cy=Math.round(cx*739/1326);
 return '<w:p><w:pPr><w:jc w:val="left"/><w:spacing w:after="80"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="'+cx+'" cy="'+cy+'"/><wp:docPr id="1" name="Hope Sojourns logo" descr="Hope Sojourns — Go with Hope, Serve with Faith."/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="0" name="hope-sojourns-logo.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rIdLogo"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="'+cx+'" cy="'+cy+'"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>';
}
function table(headers,rows,widths){
 let total=widths.reduce((a,b)=>a+b,0);
 const cell=(x,i,header,kind)=>{
  let bg=header?FOREST:kind==='total'?WASH:kind==='group'?PALE:kind==='accent'?'E2F1E8':null;
  const color=header?'FFFFFF':kind==='group'?'6B4B1E':kind==='balance'&&i>0?(String(x).startsWith('-')?RED:FOREST):kind==='gap'&&i>0&&x!==fmt(0)?RED:INK;
  return '<w:tc><w:tcPr><w:tcW w:w="'+widths[i]+'" w:type="dxa"/>'+(bg?'<w:shd w:fill="'+bg+'" w:val="clear"/>':'')+'<w:vAlign w:val="center"/></w:tcPr>'+p(x,{align:i?'right':'left',bold:header||['total','group','accent','balance','gap'].includes(kind),color,size:20,space:15})+'</w:tc>';
 };
 const row=(values,header,kind)=>'<w:tr><w:trPr><w:cantSplit/>'+(header?'<w:tblHeader/>':'')+'</w:trPr>'+values.map((x,i)=>cell(x,i,header,kind)).join('')+'</w:tr>';
 return '<w:tbl><w:tblPr><w:tblW w:type="dxa" w:w="'+total+'"/><w:tblLayout w:type="fixed"/><w:tblBorders><w:bottom w:val="single" w:sz="5" w:color="D8E3DD"/><w:insideH w:val="single" w:sz="4" w:color="D8E3DD"/></w:tblBorders><w:tblCellMar><w:top w:w="27" w:type="dxa"/><w:left w:w="105" w:type="dxa"/><w:bottom w:w="27" w:type="dxa"/><w:right w:w="105" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>'+widths.map(v=>'<w:gridCol w:w="'+v+'"/>').join('')+'</w:tblGrid>'+row(headers,true)+rows.map(r=>row(r.v,false,r.kind)).join('')+'</w:tbl>';
}
const H=t=>p(t,{style:'Heading1',keep:true});
const disclaimer='This document is an estimate only and is not a finalized quotation, invoice or commitment. It should not be considered final until all parties agree. Certain fees and expenses may be changed at any time by Hope Sojourns leadership. Actual costs, traveler participation, exchange rates, availability and arrangements may differ from these projections.';
const threshold=x=>x===null?'Not attainable':String(x);
function doc(state,logo,date=new Date(),includeScenarios=false){
 const c=M.calc(state),t=M.calc(state,state.target),name=state.name||'Untitled journey';
 const body=[picture(),p('Journey Budget Estimate',{style:'Title'}),p(name,{style:'Subtitle'}),p('Prepared '+new Intl.DateTimeFormat('en-US',{month:'long',day:'numeric',year:'numeric'}).format(date)+'; all amounts in USD',{style:'Meta'}),p('ESTIMATE ONLY: SUBJECT TO AGREEMENT AND CHANGE',{bold:true,color:FOREST,size:20,space:80}),p('Suggested donor support to reach fully costed break-even',{bold:true,color:FOREST,size:24,keep:true,space:35}),p(fmt(Math.max(0,-c.net)),{bold:true,color:c.net<0?RED:FOREST,size:44,keep:true,space:50}),p(c.net<0?'Net HS contribution is '+fmt(c.net)+' at the current projected enrollment of '+c.payers+' paying travelers. This support would offset the entire modeled shortfall, including the value of HS leadership time, rather than just the designated leader travel share.':'Net HS contribution is '+fmt(c.net)+' at the current projected enrollment. No donor support is needed to reach modeled break-even.',{space:90}),H('Traveler price and funding allocation')];
 const rows=[];
 const line=(label,value,kind)=>rows.push({v:[label,fmt(value),fmt(value*c.payers),fmt(value*t.payers)],kind});
 M.fields.forEach(([k,n])=>line(n,M.cents(state[k])));
 line('Eligible travel subtotal',c.eligible,'total');
 line('Contingency',c.contingency);
 (state.donations||[]).forEach(d=>line('Ministry donation: '+(d.name||'Unnamed ministry'),M.cents(d.amount)));
 line('Total ministry donations',c.donations,'total');
 line('HS leader travel share ('+M.num(state.sharePct)+'%)',c.leaderShare);
 line('HS organization fee',c.fee);
 if(state.priceMode==='fixed'&&c.price!==c.suggested)line('Advertised price adjustment',c.price-c.suggested);
 line('Estimated traveler price / receipts',c.price,'total');
 body.push(p(c.payers+' paying traveler'+(c.payers===1?'':'s')+' plus '+c.leaders+' non-paying HS leader'+(c.leaders===1?'':'s')+'; '+(state.priceMode==='fixed'?'fixed advertised price':'calculated price')+'. The estimated price per paying traveler is '+fmt(c.price)+'.',{bold:true,space:80}),table(['Cost or funding bucket','Per payer','Current ('+c.payers+')','Expected ('+t.payers+')'],rows,[4450,1650,1750,1750]));
 body.push(p('Journey sustainability and funding',{style:'Heading1',keep:true,breakBefore:true}),p('Current scenario: '+c.payers+' paying / '+c.leaders+' leader(s). Expected scenario: '+t.payers+' paying / '+t.leaders+' leader(s). Both assume the same per-person costs and leader count. Receipts are projected at full payment, not actual amounts received.'));
 const cr=[];
 const comp=(n,a,b,kind)=>cr.push({v:[n,fmt(a),fmt(b)],kind});
 comp('Projected traveler receipts',c.revenue,t.revenue,'total');
 comp('Direct paying traveler costs and reserves',c.payingCost,t.payingCost);
 comp('Leader travel and optional contingency',c.leaderCost,t.leaderCost);
 comp('Other organization costs',c.overhead,t.overhead);
 comp('Total cash costs and reserves',c.tripCosts+c.overhead,t.tripCosts+t.overhead,'total');
 comp('Cash contribution before leader time',c.cashNet,t.cashNet,'balance');
 comp('Leader time (internal expense)',c.leaderTime,t.leaderTime);
 comp('Net HS contribution after all modeled costs',c.net,t.net,'balance');
 comp('Designated leader travel share (included in receipts)',c.reserve,t.reserve);
 comp('HS organization fees (included in receipts)',c.operations,t.operations);
 comp('Projected cash funding needed',Math.max(0,-c.cashNet),Math.max(0,-t.cashNet),'gap');
 comp('Suggested donor support (net HS shortfall)',Math.max(0,-c.net),Math.max(0,-t.net),'gap');
 body.push(table(['Projected financial measures','Current','Expected'],cr,[5200,2200,2200]));
 const diff=t.payers-c.payers;
 const delta=(a,b)=>a===b?'equal to the expected scenario':fmt(Math.abs(a-b))+(a<b?' below':' above')+' the expected scenario';
 body.push(p(diff!==0?'Current enrollment is '+Math.abs(diff)+(diff>0?' below':' above')+' expected. Projected receipts are '+delta(c.revenue,t.revenue)+'; net HS contribution is '+delta(c.net,t.net)+' after accounting for the difference in traveler costs.':'Current enrollment matches the expected traveler count.',{style:'Note'}));
 body.push(p('The designated leader travel share is '+M.num(state.sharePct)+'% of the nine eligible travel costs, excluding ministry gifts, contingency and organization fees. Leader time is valued at '+fmt(c.leaderDailyRate)+' per day × '+c.leaderDays+' days × '+c.leaders+' leader(s) = '+fmt(c.leaderTime)+'. This is included in fully costed contribution, not in the participant price or cash costs above.',{style:'Note'}));
 body.push(H('Break-even and supporting details'));
 const br=[{v:['Eligible leader travel, funded by share plus HS fee',threshold(c.leaderTravelBE)]},{v:['Cash break-even before leader time',threshold(c.cashBreakEven)]},{v:['Fully costed break-even, including leader time',threshold(c.breakEven)],kind:'total'}];
 body.push(table(['Minimum number of paying travelers','Travelers'],br,[7400,2200]));
 body.push(p('The suggested gift is based on Net HS contribution after all modeled costs. The cash funding gap shown above is a component of the analysis, not a separate gift request; leadership time is an internal cost and may not be an additional cash expense. A gift is subject to the final confirmed budget and Hope Sojourns’ designated use of funds.',{style:'Note'}));
 body.push(H('Estimate disclaimer'),p(disclaimer,{style:'Note'}));
 if(includeScenarios){
  body.push(p('Traveler-count scenarios',{style:'Heading1',keep:true,breakBefore:true}),p('Projected traveler receipts, the combined leader share and organization fee balance versus eligible leader travel, and net HS contribution at each paying traveler count. These scenarios hold the cost assumptions and leader count constant. Current and expected enrollment are identified below.'));
  const sr=M.scenarioCounts(state).map(n=>{
   const x=M.calc(state,n),labels=[String(n)];if(n===c.payers)labels.push('current');if(n===t.payers)labels.push('expected');
   return {v:[labels.join(' / '),fmt(x.revenue),fmt(x.leaderFundingBalance),fmt(x.net),M.scenarioStatus(x)],kind:n===c.payers||n===t.payers?'total':undefined};
  });
  body.push(table(['Paying','Receipts','Share + fee vs. leader travel','HS net','Status'],sr,[1700,1850,2300,1950,1800]));
  body.push(p('All scenarios remain estimates subject to agreement and change.',{style:'Note'}));
 }
 const document=xml+'<w:document xmlns:w="'+W+'" xmlns:r="'+R+'" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><w:body>'+body.join('')+'<w:sectPr><w:footerReference w:type="default" r:id="rIdFooter"/><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="840" w:right="1320" w:bottom="840" w:left="1320" w:header="360" w:footer="360"/></w:sectPr></w:body></w:document>';
 const styles=xml+'<w:styles xmlns:w="'+W+'"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Aptos" w:hAnsi="Aptos"/><w:sz w:val="22"/><w:color w:val="'+INK+'"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="90" w:line="253" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style><w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:after="50"/><w:keepNext/></w:pPr><w:rPr><w:rFonts w:ascii="Georgia" w:hAnsi="Georgia"/><w:b/><w:sz w:val="42"/><w:color w:val="'+FOREST+'"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Subtitle"><w:name w:val="Subtitle"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:after="50"/><w:keepNext/></w:pPr><w:rPr><w:b/><w:sz w:val="26"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Meta"><w:name w:val="Estimate metadata"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:after="100"/></w:pPr><w:rPr><w:sz w:val="20"/><w:color w:val="60726B"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="180" w:after="70"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:rFonts w:ascii="Georgia" w:hAnsi="Georgia"/><w:b/><w:sz w:val="28"/><w:color w:val="'+FOREST+'"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Note"><w:name w:val="Estimate note"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:before="80" w:after="90"/></w:pPr><w:rPr><w:sz w:val="20"/><w:color w:val="60726B"/></w:rPr></w:style></w:styles>';
 const footer=xml+'<w:ftr xmlns:w="'+W+'"><w:p><w:pPr><w:jc w:val="center"/><w:spacing w:before="10" w:after="0"/><w:pBdr><w:top w:val="single" w:sz="6" w:color="'+GOLD+'"/></w:pBdr></w:pPr><w:r><w:rPr><w:color w:val="'+FOREST+'"/><w:sz w:val="18"/></w:rPr><w:t xml:space="preserve">Hope Sojourns, hopesojourns.com. Estimate only. Page </w:t></w:r><w:fldSimple w:instr="PAGE"><w:r><w:t>1</w:t></w:r></w:fldSimple></w:p></w:ftr>';
 const rel='http://schemas.openxmlformats.org/package/2006/relationships';
 const types=xml+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/></Types>';
 const rootrels=xml+'<Relationships xmlns="'+rel+'"><Relationship Id="rId1" Type="'+R+'/officeDocument" Target="word/document.xml"/></Relationships>';
 const drels=xml+'<Relationships xmlns="'+rel+'"><Relationship Id="rIdLogo" Type="'+R+'/image" Target="media/logo.png"/><Relationship Id="rIdStyles" Type="'+R+'/styles" Target="styles.xml"/><Relationship Id="rIdFooter" Type="'+R+'/footer" Target="footer1.xml"/></Relationships>';
 return zip({'[Content_Types].xml':types,'_rels/.rels':rootrels,'word/document.xml':document,'word/_rels/document.xml.rels':drels,'word/styles.xml':styles,'word/footer1.xml':footer,'word/media/logo.png':logo});
}
function crc32(bytes){let crc=0xffffffff;for(let b of bytes){crc^=b;for(let j=0;j<8;j++)crc=(crc>>>1)^(0xedb88320&-(crc&1));}return (crc^0xffffffff)>>>0;}
function zip(entries){
 const parts=[],central=[];let offset=0,cs=0,ct=0;
 for(const [name,content] of Object.entries(entries)){
  const n=enc.encode(name),d=typeof content==='string'?enc.encode(content):new Uint8Array(content),crc=crc32(d);
  let l=new Uint8Array(30+n.length),v=new DataView(l.buffer);v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x800,true);v.setUint16(12,0x5821,true);v.setUint32(14,crc,true);v.setUint32(18,d.length,true);v.setUint32(22,d.length,true);v.setUint16(26,n.length,true);l.set(n,30);parts.push(l,d);
  let h=new Uint8Array(46+n.length),w=new DataView(h.buffer);w.setUint32(0,0x02014b50,true);w.setUint16(4,20,true);w.setUint16(6,20,true);w.setUint16(8,0x800,true);w.setUint16(14,0x5821,true);w.setUint32(16,crc,true);w.setUint32(20,d.length,true);w.setUint32(24,d.length,true);w.setUint16(28,n.length,true);w.setUint32(42,offset,true);h.set(n,46);central.push(h);offset+=l.length+d.length;cs+=h.length;ct++;
 }
 const end=new Uint8Array(22),e=new DataView(end.buffer);e.setUint32(0,0x06054b50,true);e.setUint16(8,ct,true);e.setUint16(10,ct,true);e.setUint32(12,cs,true);e.setUint32(16,offset,true);
 const out=new Uint8Array(offset+cs+end.length);let pos=0;for(const b of [...parts,...central,end]){out.set(b,pos);pos+=b.length;}return out;
}
function filename(s){return ((s.name||'journey').replace(/[^a-z0-9]+/gi,'-').replace(/^-|-$/g,'').slice(0,100)||'journey')+'-Hope-Sojourns-estimate.docx';}
const api={create:doc,filename};
if(typeof module!=='undefined')module.exports=api;else root.HSWord=api;
})(typeof window!=='undefined'?window:globalThis);
