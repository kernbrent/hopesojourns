/* Loopback-only, read-only review server. Only explicit public assets and reviewed media are served. */
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),preview=path.join(root,'outputs/athens-ministries-preview');
const collection=JSON.parse(fs.readFileSync(path.join(root,'../Dimitrius-Montage/output/athens-video-collection/collection-manifest.json'),'utf8'));
const media=new Map(collection.clips.map(c=>['/__preview_media/dimitrius-'+c.number+'.mp4',c.file]));media.set('/__preview_media/dimitrius-full.mp4',collection.full_length.file);
const publicRoots=new Set(['assets','trips','past-trips','mission-journey','knowledge','interest','schedule','destination']);
const publicFiles=new Set(['index.html','styles.css','script.js','trip.js','destinations-public.js','phone-ui.js','discovery.js','discovery.css']);
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.mp4':'video/mp4','.vtt':'text/vtt; charset=utf-8'};
function json(res,data){res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data));}
function file(req,res,location){const stat=fs.statSync(location),range=req.headers.range;let start=0,end=stat.size-1,status=200;const headers={'Content-Type':mime[path.extname(location)]||'application/octet-stream','Cache-Control':'no-store','Accept-Ranges':'bytes','X-Content-Type-Options':'nosniff'};if(range){const m=/^bytes=(\d+)-(\d*)$/.exec(range);if(!m){res.writeHead(416);return res.end();}start=Number(m[1]);end=m[2]?Math.min(Number(m[2]),end):end;if(start>end){res.writeHead(416,{'Content-Range':'bytes */'+stat.size});return res.end();}status=206;headers['Content-Range']=`bytes ${start}-${end}/${stat.size}`;}headers['Content-Length']=end-start+1;res.writeHead(status,headers);if(req.method==='HEAD')return res.end();const stream=fs.createReadStream(location,{start,end});stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy());stream.pipe(res);}
const server=http.createServer((req,res)=>{try{if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);return res.end();}const url=new URL(req.url,'http://localhost'),name=decodeURIComponent(url.pathname);
 if(name==='/api/interest/public/destinations/athens')return json(res,JSON.parse(fs.readFileSync(path.join(preview,'destination.json'),'utf8')));
 if(name==='/api/interest/public/trip-stories')return json(res,fs.existsSync(path.join(preview,'stories.json'))?JSON.parse(fs.readFileSync(path.join(preview,'stories.json'),'utf8')):{stories:[]});
 if(name.startsWith('/api/'))return json(res,{enabled:false,items:[],faqs:[]});
 if(name==='/trips/athens/interviews.json'){const data=JSON.parse(fs.readFileSync(path.join(root,name),'utf8'));if(process.env.ATHENS_PREVIEW_YOUTUBE!=='1'){const g=data.collections[0];g.fullSrc='/__preview_media/dimitrius-full.mp4';g.videos.forEach((v,i)=>v.src='/__preview_media/dimitrius-'+(i+1)+'.mp4');}return json(res,data);}
 if(media.has(name))return file(req,res,media.get(name));
 const relative=name.replace(/^\//,'');if(relative&&!publicRoots.has(relative.split('/')[0])&&!publicFiles.has(relative)){res.writeHead(404);return res.end('Not found');}
 let location=path.resolve(root,'.'+name);if(location!==root&&!location.startsWith(root+path.sep)){res.writeHead(403);return res.end();}if(fs.statSync(location).isDirectory())location=path.join(location,'index.html');return file(req,res,location);
 }catch{res.writeHead(404);res.end('Not found');}});
const port=Number(process.env.ATHENS_PREVIEW_PORT||4286);server.listen(port,'127.0.0.1',()=>console.log(`Athens review: http://127.0.0.1:${port}/trips/athens/#athens-ministry-interviews`));
