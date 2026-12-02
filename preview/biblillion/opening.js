import {QUESTIONS} from './content.js';
import {DESTINATIONS} from './destinations.js';
import {stampMarkup,JOURNEY_STEPS} from './passport.js';
import {dateKey} from './engine.js';

export const OPENING_KEY='hs-biblillion-opening-v1';
export const OPENING_MS=11000;
export function shouldOpen(store,seen,today=dateKey()){
 const unfinished=[store?.daily,store?.practice].some(r=>r?.destinationId&&r.index<7);
 return !unfinished&&seen!==today;
}
export function openingFrame(elapsed){
 return {step:elapsed<2800?0:elapsed<7600?1:2,answer:elapsed<4400?0:elapsed<6000?1:2,done:elapsed>=OPENING_MS};
}
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export function createOpening({onReturn=()=>{}}={}){
 const dialog=document.querySelector('#opening-dialog');
 const media=matchMedia('(prefers-reduced-motion: reduce)');
 let resolveOpen=null,frame=null,elapsed=0,last=0,paused=false,seen=null,previousFocus=null;
 const familiar=QUESTIONS.find(q=>q.id==='mission-everyday-needs');
 const examples=['Food','Love','Someone to talk to'].map(name=>familiar.answers.find(a=>a.name===name));
 if(examples.some(a=>!a))throw Error('Opening examples need reviewed game answers.');
 const destinations=['athens','belize','mexico-city'].map(id=>{const d=DESTINATIONS.find(d=>d.id===id);return id==='mexico-city'?{...d,image:'/assets/mexico-host-2026/street-setting.webp'}:d;});

 function finish(){
  if(!resolveOpen)return;
  cancelAnimationFrame(frame);frame=null;
  const resolve=resolveOpen;resolveOpen=null;
  if(dialog.open)dialog.close();
  document.body.classList.remove('opening-active');
  resolve();onReturn();
  if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true});
 }
 function paint(){
  const state=openingFrame(elapsed);
  dialog.dataset.step=String(state.step);dialog.dataset.answer=String(state.answer);
  dialog.querySelectorAll('[data-opening-chapter]').forEach((el,i)=>{el.dataset.current=String(i===state.step);el.dataset.complete=String(i<state.step);});
  if(state.done)finish();
 }
 function tick(at){
  if(!resolveOpen||media.matches)return;
  if(!paused&&!document.hidden)elapsed+=Math.min(100,Math.max(0,at-last));
  last=at;paint();
  if(resolveOpen)frame=requestAnimationFrame(tick);
 }
 function setStatic(){
  dialog.dataset.reduced=String(media.matches);
  cancelAnimationFrame(frame);frame=null;
  if(!media.matches&&resolveOpen){last=performance.now();frame=requestAnimationFrame(tick);}
 }
 function play(){
  if(resolveOpen)return Promise.resolve();
  previousFocus=document.activeElement;elapsed=0;paused=false;
  dialog.dataset.paused='false';dialog.dataset.step='0';dialog.dataset.answer='0';
  const pause=dialog.querySelector('#opening-pause');pause.textContent='Pause';pause.setAttribute('aria-pressed','false');
  dialog.querySelector('.opening-destinations').innerHTML=destinations.map(d=>`<div class="opening-place"><img src="${d.image}" alt="" decoding="async"><span>${esc(d.name)}</span></div>`).join('');
  dialog.querySelector('.opening-examples').innerHTML=examples.map((a,i)=>`<div class="opening-answer" data-example="${i}"><span class="opening-check">✓</span><strong>${esc(a.name)}</strong><b>+${a.points}</b></div>`).join('');
  dialog.querySelector('.opening-stamps').innerHTML=JOURNEY_STEPS.map((step,i)=>`<div style="--stamp-delay:${i*.16}s">${stampMarkup(destinations[0],i,dateKey(),esc,'opening-ink')}<span>${step}</span></div>`).join('');
  const pending=new Promise(resolve=>{resolveOpen=resolve;});
  try{dialog.showModal();document.body.classList.add('opening-active');setStatic();}
  catch{finish();}
  return pending;
 }
 dialog.querySelector('#opening-skip').onclick=finish;
 dialog.querySelector('#opening-play').onclick=finish;
 dialog.querySelector('#opening-pause').onclick=()=>{
  paused=!paused;last=performance.now();dialog.dataset.paused=String(paused);
  const button=dialog.querySelector('#opening-pause');button.textContent=paused?'Resume':'Pause';button.setAttribute('aria-pressed',String(paused));
 };
 dialog.addEventListener('cancel',event=>{event.preventDefault();finish();});
 dialog.addEventListener('close',finish);
 document.addEventListener('visibilitychange',()=>{last=performance.now();dialog.dataset.background=String(document.hidden);});
 window.addEventListener('pagehide',finish);
 media.addEventListener('change',setStatic);
 return {
  async autoPlay(store){
   const today=dateKey();try{seen=localStorage.getItem(OPENING_KEY);}catch{}
   if(!shouldOpen(store,seen,today))return;
   seen=today;try{localStorage.setItem(OPENING_KEY,today);}catch{}
   await play();
  },
  play
 };
}
