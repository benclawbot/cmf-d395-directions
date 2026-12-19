/* Application-only test harness. Executes LLVM's decode of our fixed immutable
   Directions package, with a synthetic canvas ABI. This is not a D395 CPU/OS. */
class CanvasHarness{
 constructor(blob,ops,output,w=410,h=502,abi=1,now=()=>performance.now()){
   this.mem=new Uint8Array(65536);this.mem.set(blob);this.op=new Map(ops.map(([p,l,line])=>[p,[l,...line.split('\t')]]));this.out=output;this.time=now;this.base=32768;this.pc=0;this.r=new Uint32Array(16);this.r[0]=this.base;this.r[13]=65000;this.r[14]=65535;this.z=false;this.lo=false;this.stopped=false;this.touch=false;this.frames=0;this.taps=0;this.ms=0;this.wait=false;
   for(const [k,v] of [[0,abi],[2,0],[4,w],[6,h]])this.store(this.base+k,v,2);
   for(const [k,v] of [[8,200],[12,204],[16,208],[20,212],[28,216]])this.store(this.base+k,v,4);
 }
 val(t){return t[0]=='#'?Number(t.slice(1)):this.r[this.idx(t)]}
 idx(t){return {sp:13,lr:14,pc:15}[t]??Number(t.slice(1))}
 load(a,n){if(a<0||a+n>65536)throw Error('memory read outside sandbox');let v=0;for(let i=n-1;i>=0;i--)v=(v<<8)|this.mem[a+i];return v>>>0}
 store(a,v,n){if(a<0||a+n>65536)throw Error('memory write outside sandbox');for(let i=0;i<n;i++){this.mem[a+i]=v&255;v>>>=8}}
 host(ptr){const r=this.r,mem=this.mem,o=this.out; if(r[13]%8)throw Error('unaligned call');
   if(ptr==200){o.rect(r[0],r[1],r[2],r[3],this.load(r[13],4));return false}
   if(ptr==204){o.text(r[0],r[1],String.fromCharCode(...mem.slice(r[2],r[2]+r[3])),this.load(r[13],4));return false}
   if(ptr==208){this.frames++;o.present?.();return false}
   if(ptr==216){r[0]=Math.floor(this.time())>>>0;return false}
   if(ptr==212){if(this.touch){this.store(r[0],2,1);r[0]=1;this.touch=false;this.taps++;}else r[0]=0;return true}
   throw Error('unsupported host operation')
 }
 run(){
   if(this.stopped)return;let budget=10000;
   while(budget--){const p=this.pc,t=this.op.get(p);if(!t)throw Error('Invalid application instruction at '+p);
     let [sz,op,raw]=t;op=op.split('.')[0];let e=(raw||'').match(/(?:r[0-9]+|sp|lr|pc|#-?[0-9]+)/g)||[];this.pc+=sz;const idx=j=>this.idx(e[j]),v=j=>this.val(e[j]),r=this.r;
     if(op==='push'){r[13]-=e.length*4;e.forEach((x,i)=>this.store(r[13]+4*i,this.val(x),4));continue}
     if(op==='pop'){const sp=r[13];e.forEach((x,i)=>{const val=this.load(sp+4*i,4);if(x==='pc'){this.stopped=true;}else r[this.idx(x)]=val;});r[13]+=4*e.length;return}
     if(op==='mov'||op==='movs'||op==='movw'){r[idx(0)]=v(1);continue}
     if(op==='cmp'){this.z=v(0)===v(1);this.lo=v(0)<v(1);continue}
     if(op==='b'||(op==='bne'&&!this.z)||(op==='beq'&&this.z)||(op==='blo'&&this.lo)){this.pc=p+4+v(0);continue}
     if(['beq','bne','blo'].includes(op))continue;
     if(op==='cbz'){if(v(0)===0)this.pc=p+4+v(1);continue}
     if(op==='adr'){r[idx(0)]=((p+4)&~3)+v(1);continue}
     if(op==='add'&&raw.includes('lsl')){r[idx(0)]=v(1)+(v(2)<<v(3));continue}
     if(['add','adds','sub','subs','and','bic'].includes(op)){
       const x=e.length===3?v(1):v(0),y=v(e.length-1), k=idx(0);
       r[k]=op.startsWith('sub')?x-y:op.startsWith('add')?x+y:op==='and'?x&y:x&~y;
       if(op==='subs'||op==='adds')this.z=r[k]===0;continue}
     if(op.startsWith('ldr')||op==='str'){
       let a=v(1);const post=raw.includes('],'),shift=raw.includes('lsl');if(e.length>2&&!post)a+=shift?v(2)<<v(3):v(2);
       if(op==='str')this.store(a,v(0),4);else r[idx(0)]=this.load(a,op==='ldrh'?2:op==='ldrb'?1:4);
       if(post)r[idx(1)]+=v(2);continue}
     if(op==='bhs'){if(!this.lo)this.pc=p+4+v(0);continue}
     if(op==='tst'){this.z=(v(0)&v(1))===0;continue}
     if(op==='mul'||op==='muls'){r[idx(0)]=e.length===3?Math.imul(v(1),v(2)):Math.imul(v(0),v(1));continue}
     if(op==='udiv'){r[idx(0)]=Math.floor(v(1)/v(2));continue}
     if(op==='mls'){r[idx(0)]=v(3)-Math.imul(v(1),v(2));continue}
     if(op==='rsb'){r[idx(0)]=v(2)-v(1);continue}
     if(op==='lsrs'||op==='lsr'){r[idx(0)]=e.length===3?v(1)>>>v(2):v(0)>>>v(1);continue}
     if(op==='strb'){this.store(v(1)+v(2),v(0),1);continue}
     if(op==='blx'){if(this.host(v(0)))return;continue}
     throw Error('unimplemented instruction '+op)
   }throw Error('application instruction budget')
 }
 tick(tap=false){if(tap)this.touch=true;this.run();this.run()}
}

// Pure host ABI extension used only in our own compiled application build. The documented watch
// SDK does not provide it. A single running application redraws when an update event arrives.
class LiveHost extends CanvasHarness {
 constructor(image,ops,out) {
   super(image,ops,out);this.box=0x9000;this.pending=null;
   this.store(this.base+2,0xd395,2);this.store(this.base+32,this.box,4);
   this.store(this.box,28,1);this.mem.set([0x6e,0x31,0x53],this.box+1);this.tick();
 }
 host(ptr){
   if(ptr===212&&this.pending){this.mem.set(this.pending,this.box+1);this.pending=null;
     this.store(this.r[0],113,1);this.r[0]=1;return true}
   return super.host(ptr);
 }
 receive(frame){
   if(frame.length!==28||frame[0]!==110||frame[1]!==49||frame[2]!==83)throw Error('Not a Vela n1S state');
   this.pending=frame;const before=this.frames;for(let i=0;i<5&&this.frames===before;i++)this.run();
   if(this.frames!==before+1||this.pending)throw Error('Application did not consume live state');
 }
}
