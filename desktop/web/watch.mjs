import {$,key,setup,api} from './common.mjs';
const b=await fetch('/program.json').then(r=>r.json());const bin=Uint8Array.from(atob(b.image),c=>c.charCodeAt(0));const canvas=$('screen');const ctx=canvas.getContext('2d');
const bg='#131e24';let lastRev=-1,expires=0,busy=false;
const rgb=t=>'rgb('+[((t>>11)&31)*255/31,((t>>5)&63)*255/63,(t&31)*255/31].map(Math.round).join(',')+')';
function hide(s){ctx.fillStyle=bg;ctx.fillRect(0,0,410,502);$('blank').hidden=false;$('blank').textContent=s;$('status').textContent=s;expires=0;lastRev=-1;canvas.removeAttribute('aria-description')}
let machine=null;let texts=[];
function render(p){const bytes=p.hex;if(!/^6e3153[0-9a-f]{50}$/.test(bytes))throw Error('Invalid navigation update');const x=Uint8Array.from(bytes.match(/../g),s=>parseInt(s,16));texts=[];
 const out={rect(x,y,w,h,col){ctx.fillStyle=rgb(col);ctx.fillRect(x,y,w,h)},text(x,y,s,col){texts.push(s);ctx.fillStyle=rgb(col);ctx.font='bold 17px monospace';ctx.textBaseline='top';for(let i=0;i<s.length;i++)ctx.fillText(s[i],x+i*16,y)}};
 if(!machine){machine=new LiveHost(bin,b.ops,out);texts=[]}machine.receive(x);$('blank').hidden=true;
 const m=x[6]|(x[7]<<8),name=texts.find(s=>!s.includes('/')&&s!=='m')||'Directions';$('status').textContent=name+(texts.includes('m')?' · '+m+' m':'')+' · '+p.source;canvas.setAttribute('aria-description',$('status').textContent);
}
async function poll(){if(busy||!key())return;busy=true;try{const p=await api('state');if(p.status!=='fresh')hide(p.status==='stale'?'Signal stale · waiting for a new turn':'Waiting for phone');else{expires=performance.now()+p.ttl;if(lastRev!==p.rev){render(p);lastRev=p.rev}}}catch(e){hide('Disconnected · retrying')}finally{busy=false}}
setup(poll);poll();setInterval(poll,400);setInterval(()=>{if(expires&&performance.now()>=expires)hide('Signal stale · waiting for a new turn')},200);
