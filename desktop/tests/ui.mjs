// Runs the production browser controllers against a real HTTP server, isolated JS contexts and mock DOM/GPS/canvas APIs.
import vm from 'node:vm';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {start} from '../bridge.mjs';import {setTimeout as sleep} from 'node:timers/promises';
const at=f=>new URL('../web/'+f,import.meta.url);let now=0;
const realm=async(role,server,port,key)=>{
 const nodes={},timers=[],posted=[],drawn=[],ctx={},listeners={};let gpsCB=null,offline=false;
 const elm=(id)=>nodes[id]??=(Object.assign({value:'',textContent:'',hidden:false,files:[],add(){},classList:{toggle(){}},dataset:{},reportValidity(){return true},setAttribute(){},removeAttribute(){},getContext(){return ctx}},id==='distance'?{valueAsNumber:250}:{}));
 const buttons=[3,1,6].map(n=>({...elm('k'+n),dataset:{k:String(n)}}));
 const store=new Map();ctx.fillText=(s,x,y)=>drawn.push(['text',s,x,y]);ctx.fillRect=(...v)=>drawn.push(v);
 const base='http://127.0.0.1:'+port;
 const scope=vm.createContext({document:{getElementById:elm,querySelectorAll:()=>buttons,addEventListener:(k,f)=>listeners[k]=f},window:{isSecureContext:true},navigator:{geolocation:{clearWatch(){gpsCB=null},watchPosition(cb){gpsCB=cb;return 2}}},location:{hash:'#'+key,pathname:role},history:{replaceState(){}},sessionStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},Option:function(t,v){this.text=t;this.value=v},AbortSignal,performance,atob,setInterval:f=>(timers.push(f),1),fetch:async(u,opts={})=>{if(offline)throw Error('offline');if(opts.body)posted.push(JSON.parse(opts.body));return fetch(new URL(u,base),opts)},console});
 if(role==='watch')vm.runInContext(await readFile(at('harness.js'),'utf8'),scope);
 const mods=new Map();async function get(name){if(mods.has(name))return mods.get(name);const m=new vm.SourceTextModule(await readFile(at(name),'utf8'),{context:scope,identifier:name});mods.set(name,m);return m}
 const m=await get(role+'.mjs');await m.link(x=>get(x.replace('./','')));await m.evaluate();
 return {elm,nodes,buttons,timers,posted,drawn,offline:v=>offline=v,geo:(lat,lon)=>gpsCB?.({coords:{latitude:lat,longitude:lon,accuracy:8},timestamp:Date.now()})};
};
const {port,server,key}=await start({port:0,now:()=>now});
try{
 const phone=await realm('sender',server,port,key),screen=await realm('watch',server,port,key);
 await phone.elm('start').onclick();await sleep(40);let checks=0;
 async function expect(s,b=false){await sleep(45);await screen.timers[0]();assert.ok(screen.elm('status').textContent.toLowerCase().includes(s.toLowerCase()),screen.elm('status').textContent);assert.equal(screen.elm('blank').hidden,!b);checks++}
 for(const [i,k,d,t] of [[0,3,321,'TURN LEFT'],[1,1,135,'STRAIGHT'],[2,6,78,'TURN RIGHT']]){phone.elm('distance').valueAsNumber=d;phone.buttons[i].onclick();await expect(t+' · '+d+' m · manual')}
 screen.offline(true);await expect('disconnected',true);screen.offline(false);await expect('TURN RIGHT · 78 m');now+=12001;await expect('stale',true);
 phone.elm('route').files=[{size:90,text:async()=>JSON.stringify([{lat:0,lon:0,turn:3},{lat:0,lon:.001,turn:6},{lat:0,lon:.002,turn:13}])}];await phone.elm('route').onchange();await sleep(30);
 phone.elm('gps').onclick();phone.geo(0,-.002);await expect('TURN LEFT · 222 m · route gps');phone.geo(0,0);await expect('TURN RIGHT · 111 m');phone.geo(0,.001);await expect('STRAIGHT · 111 m');phone.geo(0,.002);await expect('ARRIVED · route gps');
 phone.elm('stop').onclick();await expect('waiting for phone',true);assert.ok(screen.drawn.length>100);assert.ok(phone.posted.every(body=>Object.keys(body).every(k=>['session','n','turn','metres','source'].includes(k))));console.log('PASS production scripts in two separate JS host contexts, '+checks+' transition checks, native canvas calls, separate HTTP clients; simulated DOM/GPS; no coordinates sent.');
}finally{server.closeAllConnections();await new Promise(ok=>server.close(ok))}
