// Deterministic scatter: stable on refresh, no collisions, highest weight centered.
export function bubbleLayout(rows,width=320,seed='cloud'){
 width=Math.max(240,width);const items=[...rows].sort((a,b)=>b.count-a.count||a.answer.localeCompare(b.answer)).slice(0,20);if(!items.length)return {height:180,bubbles:[]};
 const max=items[0].count,min=items.at(-1).count,largest=Math.min(132,width*.4),smallest=48;
 let state=2166136261;for(const c of seed)state=Math.imul(state^c.charCodeAt(0),16777619)>>>0;
 const rand=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
 for(let height=Math.max(330,items.length*30);height<=1530;height+=120){const placed=[];let fits=true;
  for(let i=0;i<items.length;i++){const row=items[i],weight=max===min?1:(row.count-min)/(max-min),size=max===min?Math.min(largest,88):smallest+(largest-smallest)*weight;let chosen=null;
   if(!i)chosen={...row,size,x:width/2,y:height/2};else{const phase=rand()*Math.PI*2;for(let k=0;k<8000;k++){const radius=8+Math.sqrt(k)*5,angle=phase+k*2.399963229728653,x=width/2+Math.cos(angle)*radius,y=height/2+Math.sin(angle)*radius;if(x-size/2<3||x+size/2>width-3||y-size/2<3||y+size/2>height-3)continue;if(placed.every(p=>Math.hypot(p.x-x,p.y-y)>=(p.size+size)/2+5)){chosen={...row,size,x,y};break;}}}
   if(!chosen){fits=false;break;}placed.push(chosen);
  }
  if(fits)return {height,bubbles:placed};
 }
 return {height:180,bubbles:[]};
}
