import {$,key,setup,api} from './common.mjs';import {turns,validateRoute,advance} from './route.mjs';
let session='',seq=0,gps=null,points=[],index=0,lastGeo=null,sourceGeneration=0,opening=false;
const msg=s=>{$('status').textContent=s};
turns.forEach((t,i)=>$('maneuver').add(new Option(t,i)));$('maneuver').value=3;
setup(()=>msg('Paired. Start sender.'));
function select(k){$('maneuver').value=k;document.querySelectorAll('[data-k]').forEach(b=>b.classList.toggle('sel',Number(b.dataset.k)===Number(k)))}
function stopLoc(){sourceGeneration++;if(gps!==null)navigator.geolocation.clearWatch(gps);gps=null;lastGeo=null}
async function open(){if(opening)return;opening=true;stopLoc();try{if(!key())throw Error('Enter the pairing code first.');({session}=await api('session',{}));seq=0;msg('Connected. Ready for a cue.')}catch(e){session='';msg(e.message)}finally{opening=false}}
$('start').onclick=open;
async function send(turn,metres,source){if(!session)return msg('Start sender first.');const n=++seq;try{await api('cue',{session,n,turn,metres,source});if(n===seq)msg('Sent: '+turns[turn]+' · '+metres+' m ('+source+')')}catch(e){if(n===seq)msg(e.message)}}
async function clear(){if(!session)return;const n=++seq;try{await api('stop',{session,n});if(n===seq)msg('Display cleared.')}catch(e){if(n===seq)msg(e.message)}}
function manual(){stopLoc();if(!$('distance').reportValidity())return;const m=$('distance').valueAsNumber;if(!Number.isInteger(m))return msg('Use a whole number of metres.');send(Number($('maneuver').value),m,'manual')}
document.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{select(b.dataset.k);manual()});$('send').onclick=manual;$('maneuver').onchange=()=>select($('maneuver').value);select(3);
$('stop').onclick=()=>{stopLoc();clear()};
$('route').onchange=async()=>{stopLoc();clear();points=[];index=0;try{const file=$('route').files[0];if(!file||file.size>256000)throw Error('Choose a file under 250 KiB.');points=validateRoute(JSON.parse(await file.text()));$('routeStatus').textContent=points.length+' cue points ready. No file is uploaded.'}catch(e){$('routeStatus').textContent=e.message}};
function update(g){if(!g||!Number.isFinite(g.time)||Date.now()-g.time>=10000){$('routeStatus').textContent='Waiting for a fresh GPS fix.';clear();return;}const x=advance(points,index,g);if(x.status==='weak'||x.status==='far'){lastGeo=null;$('routeStatus').textContent=x.status==='far'?'Next waypoint beyond display range.':'GPS accuracy too low.';clear();return}index=x.index;$('routeStatus').textContent=x.status==='arrived'?'Cue sheet complete.':'Next point '+(index+1)+' of '+points.length;send(x.turn,x.metres,'route gps');if(x.status==='arrived')stopLoc()}
$('gps').onclick=()=>{if(!session||!points.length){$('routeStatus').textContent='Start the sender and load a cue sheet first.';return}if(!window.isSecureContext||!navigator.geolocation){$('routeStatus').textContent='Use the USB localhost connection for GPS.';return}stopLoc();index=0;const id=sourceGeneration;$('routeStatus').textContent='Waiting for a GPS fix…';clear();gps=navigator.geolocation.watchPosition(p=>{if(id!==sourceGeneration)return;lastGeo={lat:p.coords.latitude,lon:p.coords.longitude,accuracy:p.coords.accuracy,time:p.timestamp};update(lastGeo)},err=>{if(id!==sourceGeneration)return;lastGeo=null;$('routeStatus').textContent='No GPS fix: '+err.message;clear()},{enableHighAccuracy:true,maximumAge:0,timeout:10000})};
$('gpsStop').onclick=()=>{stopLoc();clear();$('routeStatus').textContent='GPS stopped.'};
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopLoc();clear();$('routeStatus').textContent='Paused when sender left the foreground.'}});
