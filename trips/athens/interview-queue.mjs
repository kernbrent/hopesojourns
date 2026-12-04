/* Scheduling is independent of the video provider; a countdown stays within its ministry. */
export function createInterviewQueue(groups, {schedule=setTimeout, cancel=clearTimeout, onSelect=()=>{}, onCountdown=()=>{}}={}) {
  let current=null, timer=null, seconds=null, automatic=true, version=0;
  const stop=()=>{if(timer!==null)cancel(timer);timer=null;seconds=null;};
  const snapshot=()=>({current:current&&{...current},seconds,automatic});
  function select(groupId,index,{play=false}={}) {
    const group=groups.find(g=>g.id===groupId);
    if(!group || (index!==-1 && (!Number.isInteger(index)||index<0||index>=group.videos.length)))return false;
    stop();current={groupId,index,version:++version};onCountdown(snapshot());onSelect(snapshot(),play);return true;
  }
  function ended(groupId,index) {
    if(!current||current.groupId!==groupId||current.index!==index||timer!==null)return false;
    const group=groups.find(g=>g.id===groupId);
    if(!automatic||index<0||index>=group.videos.length-1){onCountdown(snapshot());return false;}
    const token=current.version;seconds=5;onCountdown(snapshot());
    const tick=()=>{
      if(!current||current.version!==token||!automatic)return;
      seconds-=1;
      if(seconds===0){timer=null;select(groupId,index+1,{play:true});return;}
      onCountdown(snapshot());timer=schedule(tick,1000);
    };
    timer=schedule(tick,1000);return true;
  }
  return {select,ended,snapshot,cancel(){stop();onCountdown(snapshot());},setAutomatic(value){automatic=!!value;if(!automatic)stop();onCountdown(snapshot());},dispose(){stop();current=null;version++;}};
}
