import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import vm from 'node:vm';
import {start,LABELS,packet} from '../bridge.mjs';import {advance,validateRoute,metres} from '../web/route.mjs';
test('real loopback requests, replacement, replay, stale and reconnect, with the native rendering path',async()=>{
 let now=100;const {port,server,key}=await start({port:0,now:()=>now});try{
 const base='http://127.0.0.1:'+port;const url=(p)=>base+'/api/'+p;
 const req=(p,body,h={})=>fetch(url(p),{method:body?'POST':'GET',body:body&&JSON.stringify(body),headers:{Authorization:'Bearer '+key,'Content-Type':'application/json',...h}});
 const get=async()=>await(await req('state')).json();const post=async(p,body)=>await(await req(p,body)).json();
 assert.equal((await req('state',null,{Authorization:'Bearer wrong'})).status,401);assert.equal((await req('session',{},{Origin:'https://outside.invalid'})).status,403);
 assert.equal((await get()).status,'waiting');const {session}=await post('session',{});let n=0;
 const basebody=()=>({session,n:++n,turn:3,metres:251,source:'manual'});
 const bundle=JSON.parse(readFileSync(new URL('../web/program.json',import.meta.url)));const blob=Buffer.from(bundle.image,'base64');const H=vm.runInThisContext(readFileSync(new URL('../web/harness.js',import.meta.url),'utf8')+';LiveHost');
 const digits=['111101101101111','010110010010111','111001111100111','111001111001111','101101111001001','111100111001111','111100111101111','111001001001001','111101111101111','111101111001111'];
 let texts=[],dots=[];const h=new H(blob,bundle.ops,{rect(x,y,w,hh){if(w===12&&hh===12&&y>=356&&y<=404)dots.push([x,y])},text(x,y,s){texts.push(s)}}); let frames=h.frames;
 for(const [turn,d] of [[3,251],[1,650],[6,87],[6,25],[13,0]]){
  const body={...basebody(),turn,metres:d};assert.equal((await req('cue',body)).status,200);const a=await get(),b=await get();assert.equal(a.hex,b.hex);assert.equal(a.status,'fresh');
  texts=[];dots=[];h.receive(Buffer.from(a.hex,'hex'));assert.equal(h.frames,++frames);assert.ok(texts.includes(LABELS[turn]));if(turn!==13){const chars=String(d),sx=(376-48*chars.length)>>1;let obs='';for(let j=0;j<chars.length;j++){let bits='';for(let k=0;k<15;k++)bits+=dots.some(([x,y])=>x===sx+48*j+12*(k%3)&&y===356+12*Math.floor(k/3))?'1':'0';obs+=digits.indexOf(bits)}assert.equal(obs,chars)}
  assert.equal((await req('cue',body)).status,409);
 }
 const before=await get();for(const variant of [{metres:-1},{metres:65536},{metres:2.3},{turn:50},{source:'gmap'},{lat:42}])assert.equal((await req('cue',{...basebody(),...variant})).status,422);assert.equal((await get()).rev,before.rev);
 now+=12001;const stale=await get();assert.equal(stale.status,'stale');assert.equal(stale.hex,undefined);
 const s2=await post('session',{});assert.equal((await req('cue',basebody())).status,409);let fresh={...basebody(),session:s2.session,source:'route gps'};assert.equal((await req('cue',fresh)).status,200);await post('stop',{session:s2.session,n:++n});assert.equal((await get()).status,'waiting');
 assert.equal(packet(258,6,350,'route gps').slice(0,16),'6e31530211065e01');
 }finally{server.closeAllConnections();await new Promise(ok=>server.close(ok))}
});
test('local cue progression and uncertain GPS',()=>{
 const p=validateRoute([{lat:0,lon:0,turn:3},{lat:0,lon:.001,turn:6},{lat:0,lon:.002,turn:13}]);
 assert.equal(advance(p,0,{lat:0,lon:-.002,accuracy:8}).turn,3);assert.equal(advance(p,0,{lat:0,lon:0,accuracy:8}).metres,111);assert.equal(advance(p,1,{lat:0,lon:.001,accuracy:8}).turn,1);assert.equal(advance(p,2,{lat:0,lon:.002,accuracy:8}).turn,13);
 assert.equal(advance(p,0,{lat:0,lon:0,accuracy:60}).status,'weak');assert.equal(advance(p,0,{lat:0,lon:1,accuracy:8}).status,'far');assert.throws(()=>validateRoute([{lat:-100,lon:0,turn:6}]));assert.ok(metres({lat:0,lon:179.999},{lat:0,lon:-179.999})<230)
});
