import {readFile} from 'node:fs/promises';
const data=JSON.parse(await readFile(new URL('../trips/athens/interviews.json',import.meta.url),'utf8'));
const missing=[];for(const group of data.collections){if(!/^[A-Za-z0-9_-]{11}$/.test(group.fullYoutubeId||''))missing.push(group.id+': full interview YouTube ID');if(group.fullCaptionsReviewed!==true)missing.push(group.id+': full interview caption review');for(const [i,v]of group.videos.entries()){if(!/^[A-Za-z0-9_-]{11}$/.test(v.youtubeId||''))missing.push(group.id+': question '+(i+1)+' YouTube ID');if(v.captionsReviewed!==true)missing.push(group.id+': question '+(i+1)+' caption review');}}
console.log(JSON.stringify({ready:missing.length===0,missing},null,2));if(process.argv.includes('--release')&&missing.length)process.exitCode=1;
