// The automatic screen is an early rejection layer. Only MMT-approved custom
// names are public, so an unfamiliar or obfuscated name cannot bypass review.
const blocked=['fuck','shit','bitch','cunt','cock','dick','pussy','asshole','motherfucker','nigger','nigga','faggot','retard','porn','nazi','hitler','rape','rapist','kill yourself','suicide'];
const reserved=/\b(admin|administrator|moderator|official|staff|support)\b|hope\s*sojourns|christian\s*steps/i;
export function playerName(value){
 if(typeof value!=='string')return {ok:false,message:'Enter a player name.'};
 const name=value.normalize('NFKC').trim().replace(/\s+/g,' ');
 if(name.length<2||name.length>20||!/[a-z]/i.test(name)||!/^[a-z0-9 '-]+$/i.test(name))return {ok:false,message:'Use 2–20 English letters, numbers, spaces, apostrophes or hyphens. Include a letter.'};
 const words=name.toLowerCase().replace(/[01345789]/g,c=>({'0':'o','1':'i','3':'e','4':'a','5':'s','7':'t','8':'b','9':'g'})[c]),compact=words.replace(/[^a-z]/g,'');
 if(blocked.some(word=>compact.includes(word.replace(/[^a-z]/g,'')))||reserved.test(words))return {ok:false,message:'Choose a friendly player name without profanity, harmful language or staff impersonation.'};
 return {ok:true,name};
}
