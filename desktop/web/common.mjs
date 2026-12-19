const keyFromHash=location.hash.slice(1);
if(keyFromHash){sessionStorage.setItem('vela-session-key',keyFromHash);history.replaceState(null,'',location.pathname)}
export const $=id=>document.getElementById(id);
export const key=()=>sessionStorage.getItem('vela-session-key')||'';
export function setup(fn){$('pair').hidden=!!key();$('pair').onsubmit=e=>{e.preventDefault();sessionStorage.setItem('vela-session-key',$('key').value.trim());$('key').value='';$('pair').hidden=true;fn()}}
export async function api(path,body){const r=await fetch('/api/'+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+key(),...(body?{'Content-Type':'application/json'}:{})},body:body&&JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(3500)});const j=await r.json();if(!r.ok){if(r.status===401)$('pair').hidden=false;throw Error(j.error||String(r.status))}return j}
