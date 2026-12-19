/* Runs only the fixed local renderer shipped with this test, never remote code. */
import {readFileSync} from 'node:fs';
import {createInterface} from 'node:readline';
import vm from 'node:vm';
const app=JSON.parse(readFileSync(new URL('../desktop/web/program.json',import.meta.url)));
const Host=vm.runInNewContext(readFileSync(new URL('../desktop/web/harness.js',import.meta.url),'utf8')+';LiveHost',{performance});
const glyphs=['111101101101111','010110010010111','111001111100111','111001111001111','101101111001001','111100111001111','111100111101111','111001001001001','111101111101111','111101111001111'];
let dots=[],labels=[],host;
function fresh(){host=new Host(Buffer.from(app.image,'base64'),app.ops,{text(x,y,s){labels.push(s)},rect(x,y,w,h){if(w===12&&h===12&&y>=356&&y<=404)dots.push([x,y])}})}
fresh();
for await (const line of createInterface({input:process.stdin})) {
 if(line==='clear'){fresh();console.log('{"status":"cleared"}');continue}
 labels=[];dots=[];host.receive(Buffer.from(line,'hex'));
 const width=dots.length?(Math.max(...dots.map(a=>a[0]))-Math.min(...dots.map(a=>a[0]))):0;
 let distance=null;
 for(let n=1;n<=5 && dots.length;n++){
   const sx=(376-48*n)>>1;let s='';
   for(let i=0;i<n;i++){let bits='';for(let k=0;k<15;k++)bits+=dots.some(([x,y])=>x===sx+48*i+12*(k%3)&&y===356+12*Math.floor(k/3))?'1':'0';const digit=glyphs.indexOf(bits);if(digit===-1)break;s+=digit}
   if(s.length===n&&width<=48*n){distance=Number(s);break}
 }
 console.log(JSON.stringify({labels,metres:distance}));
}
