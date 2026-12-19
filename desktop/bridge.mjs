import http from 'node:http';
import {randomBytes} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
export const LABELS=['NO MANEUVER','STRAIGHT','SLIGHT LEFT','TURN LEFT','SHARP LEFT','SLIGHT RIGHT','TURN RIGHT','SHARP RIGHT','KEEP LEFT','KEEP RIGHT','U-TURN','ROUNDABOUT','OFF ROUTE','ARRIVED'];
const files=new Map(Object.entries({'/':'sender.html','/send':'sender.html','/watch':'watch.html','/sender.mjs':'sender.mjs','/route.mjs':'route.mjs','/watch.mjs':'watch.mjs','/common.mjs':'common.mjs','/ui.css':'ui.css','/harness.js':'harness.js','/program.json':'program.json'}));
const mime={html:'text/html; charset=utf-8',js:'text/javascript',mjs:'text/javascript',css:'text/css',json:'application/json'};
export function packet(n,k,m,source){const b=Buffer.alloc(28);b.write('n1S');b[3]=n&255;b[4]=1|(k===13?2:0)|(source==='route gps'?16:0);b[5]=k;b.writeUInt16LE(m,6);return b.toString('hex');}
export function start({port=8787,stale=12000,now=Date.now}={}){
 const key=randomBytes(8).toString('hex');let session=null,lastN=-1,last=null,rev=0;
 const state=()=>!last?{status:'waiting',rev}:now()-last.at>=stale?{status:'stale',rev}:{status:'fresh',rev,ttl:Math.max(0,stale-(now()-last.at)),hex:last.hex,source:last.source};
 const server=http.createServer(async(req,res)=>{
  const done=(s,data,type='application/json')=>{res.writeHead(s,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'"});res.end(type==='application/json'?JSON.stringify(data):data)};
  try{
   const hosts=['127.0.0.1','localhost'].map(h=>h+':'+server.address().port),host=req.headers.host;
   if(!hosts.includes(host)||req.headers.origin&&req.headers.origin!=='http://'+host)return done(403,{error:'Local use only'});
   const path=req.url;
   if(files.has(path)&&req.method==='GET'){const f=files.get(path);return done(200,await readFile(new URL('./web/'+f,import.meta.url)),mime[f.split('.').pop()]==='application/json'?'application/json; charset=utf-8':mime[f.split('.').pop()])}
   if(!['/api/session','/api/cue','/api/state','/api/stop'].includes(path))return done(404,{error:'Not found'});
   if(req.headers.authorization!=='Bearer '+key)return done(401,{error:'Enter the pairing code printed by the bridge'});
   if(path==='/api/state'&&req.method==='GET')return done(200,state());
   if(req.method!=='POST'||!req.headers['content-type']?.startsWith('application/json'))return done(405,{error:'Application JSON POST required'});
   const chunks=[];let size=0;for await(const chunk of req){if((size+=chunk.length)>768)return done(413,{error:'Body too large'});chunks.push(chunk)}
   let body;try{body=JSON.parse(Buffer.concat(chunks))}catch{return done(400,{error:'Invalid JSON'})}
   if(!body||Array.isArray(body)||typeof body!=='object')return done(422,{error:'Invalid object'});
   if(path==='/api/session'){if(Object.keys(body).length)return done(422,{error:'Empty object expected'});session=randomBytes(8).toString('hex');last=null;lastN=-1;rev++;return done(200,{session})}
   if(!session||body.session!==session)return done(409,{error:'Sender changed. Start a new session.'});
   if(!Number.isSafeInteger(body.n)||body.n<0||body.n<=lastN)return done(409,{error:'Late or duplicate update'});
   if(path==='/api/stop'){if(Object.keys(body).length!==2)return done(422,{error:'Invalid stop'});last=null;lastN=body.n;rev++;return done(200,{status:'stopped'})}
   if(path!=='/api/cue'||Object.keys(body).some(k=>!['session','n','turn','metres','source'].includes(k))||!Number.isInteger(body.turn)||body.turn<0||body.turn>13||!Number.isInteger(body.metres)||body.metres<0||body.metres>65535||!['manual','route gps','maps android'].includes(body.source))return done(422,{error:'Expected turn 0–13, integer metres 0–65535, and a supported source; no position fields accepted'});
   lastN=body.n;last={at:now(),hex:packet(lastN,body.turn,body.metres,body.source),source:body.source};rev++;return done(200,{rev});
  }catch{if(!res.headersSent)done(500,{error:'Server error'});else res.end()}
 });
 server.requestTimeout=6000;server.headersTimeout=5000;
 return new Promise((ok,no)=>{server.once('error',no);server.listen(port,'127.0.0.1',()=>ok({server,key,port:server.address().port}))});
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))start().then(({port,key})=>console.log('Private bridge is running. It binds to loopback only.\nComputer display: http://localhost:'+port+'/watch#'+key+'\nSender on another tab or USB-connected Android: http://localhost:'+port+'/send#'+key+'\nAndroid USB: adb reverse tcp:'+port+' tcp:'+port+'\nPairing code (if opening without fragment): '+key+'\nNo physical watch connected. Stop with Ctrl+C.')).catch(e=>{console.error(e.message);process.exitCode=1});
