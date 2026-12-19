export const turns=['NO MANEUVER','STRAIGHT','SLIGHT LEFT','TURN LEFT','SHARP LEFT','SLIGHT RIGHT','TURN RIGHT','SHARP RIGHT','KEEP LEFT','KEEP RIGHT','U-TURN','ROUNDABOUT','OFF ROUTE','ARRIVED'];
export function validateRoute(v){
 if(!Array.isArray(v)||!v.length||v.length>2048)throw Error('Expected 1–2048 ordered cue points.');
 return v.map((p,i)=>{if(!p||!Number.isFinite(p.lat)||Math.abs(p.lat)>90||!Number.isFinite(p.lon)||Math.abs(p.lon)>180||!Number.isInteger(p.turn)||p.turn<1||p.turn>13||p.turn===12||p.turn===13&&i!==v.length-1)throw Error('Invalid waypoint #'+(i+1));return {lat:p.lat,lon:p.lon,turn:p.turn}});
}
export function metres(a,b){const r=Math.PI/180,x=(b.lat-a.lat)*r/2,y=(b.lon-a.lon)*r/2;return 12742000*Math.asin(Math.min(1,Math.sqrt(Math.sin(x)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin(y)**2)))}
export function advance(points,index,geo){
 if(!Number.isInteger(index)||index<0||index>points.length)throw Error('Invalid progress');
 if(!Number.isFinite(geo.accuracy)||geo.accuracy<0||geo.accuracy>40||!Number.isFinite(geo.lat)||Math.abs(geo.lat)>90||!Number.isFinite(geo.lon)||Math.abs(geo.lon)>180)return {index,status:'weak'};
 while(index<points.length&&metres(geo,points[index])<=Math.min(20,Math.max(10,geo.accuracy)))index++;
 if(index===points.length)return {index,status:'arrived',turn:13,metres:0};
 const d=Math.round(metres(geo,points[index]));if(d>65535)return {index,status:'far'};
 // Last bend still communicates its maneuver until passed; an arrival waypoint uses STRAIGHT until crossing radius.
 return {index,status:'active',turn:points[index].turn===13?1:points[index].turn,metres:d};
}
