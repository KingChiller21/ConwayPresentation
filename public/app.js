'use strict';
const $=id=>document.getElementById(id);
let state=null,mode='',id='',token='',events=null,localClock=null,zoom=1,busy=false,connected=false,brush='cell',recovering=false,panX=0,panY=0;
const offlineFile=location.protocol==='file:'||window.CONWAY_OFFLINE===true;
const storage={get(k){try{return localStorage.getItem(k);}catch{return null;}},set(k,v){try{localStorage.setItem(k,v);}catch{}}};
function status(text){$('status').textContent=text;}
function error(e){(mode?$('error'):$('homeError')).textContent=e?.message||String(e);}
function theme(t){document.documentElement.dataset.theme=t;storage.set('conway-theme',t);$('theme').textContent=t==='dark'?'Hell':'Dunkel';draw();}
theme(storage.get('conway-theme')==='light'?'light':'dark');
$('theme').onclick=()=>theme(document.documentElement.dataset.theme==='dark'?'light':'dark');
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else status('Vollbild nicht verfügbar');}catch{status('Vollbild nicht verfügbar');}};
async function api(path,body,auth){const response=await fetch(path,{method:body===undefined?'GET':'POST',headers:{...(body===undefined?{}:{'content-type':'application/json'}),...(auth?{authorization:'Bearer '+auth}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});const data=await response.json();if(!response.ok){const e=Error(data.error||'Verbindung fehlgeschlagen');e.status=response.status;throw e;}return data;}
function normalize(s){if(!s.packed)return s;const raw=atob(s.packed),ages=Array.from(raw,c=>c.charCodeAt(0));return{...s,ages,cells:ages.map(n=>n?1:0)};}
function waiting(){state=null;connected=true;status('Verbunden · wartet auf Start');$('waitingPanel').hidden=false;$('levelLabel').textContent='Gleich geht es los';$('gen').textContent='–';$('pop').textContent='–';$('size').textContent='–';$('ruleHint').hidden=mode==='viewer';$('ruleHint').textContent='Live-Simulation';}
function init(m){mode=m;$('home').hidden=true;$('session').hidden=false;$('role').textContent=m==='viewer'?'ZUSCHAUER · LIVE':m==='offline'?'EINZELGERÄT':'MODERATOR';$('controls').hidden=m==='viewer';document.querySelector('.workspace').classList.toggle('viewer',m==='viewer');$('viewerHint').hidden=m!=='viewer';$('sharePanel').hidden=m!=='moderator';$('audienceMetric').hidden=m!=='moderator';$('audienceCount').textContent='–';if(m==='moderator'){
 const url=location.origin+'/live';$('viewerLink').href=url;$('viewerUrl').textContent=url;$('sessionCode').textContent=id;
 $('copy').onclick=async()=>{try{await navigator.clipboard.writeText(url);$('copy').textContent='Link kopiert';setTimeout(()=>$('copy').textContent='Zuschauerlink kopieren',2000);}catch{prompt('Zuschauerlink kopieren:',url);}};
 }if(m==='offline'){status('Lokal · ohne Synchronisierung');connected=true;}zoom=1;panX=panY=0;draw();}
function closeStreams(){if(events)events.close();events=null;clearInterval(localClock);localClock=null;}
function subscribeViewer(){closeStreams();connected=false;status('Verbinde mit der Präsentation …');events=new EventSource('/api/live/events');events.onmessage=e=>{connected=true;const payload=JSON.parse(e.data);if(payload.waiting){waiting();return;}update(normalize(payload));status('Live verbunden');};events.onerror=()=>{connected=false;status('Verbindung unterbrochen · verbindet neu');};}
function subscribeSession(){if(events)events.close();connected=false;status('Verbinde …');events=new EventSource('/api/sessions/'+id+'/events');events.onmessage=e=>{connected=true;status('Live verbunden');update(JSON.parse(e.data));};events.addEventListener('audience',e=>{if(mode==='moderator'){const data=JSON.parse(e.data);$('audienceCount').textContent=String(data.count);}});events.onerror=async()=>{connected=false;status('Verbindung unterbrochen · verbindet neu');controls();if(mode!=='moderator'||recovering)return;recovering=true;try{const resp=await fetch('/api/sessions/'+id);if(resp.status===404){status('Sitzung neu aufbauen …');await startOnline(true);}}catch{/* EventSource reconnects automatically after temporary network errors */}finally{recovering=false;}};}
async function startOnline(recover=false){let btn=$('create');try{btn.disabled=true;const data={presenterToken:storage.get('conway-presenter-token')||''};let r;try{r=await api('/api/live/start',data);}catch(e){if(e.status!==403)throw e;const key=prompt('Moderator-Schlüssel der Präsentation:');if(!key)throw e;data.adminKey=key;r=await api('/api/live/start',data);}
 closeStreams();id=r.id;token=r.token;storage.set('conway-token-'+id,token);storage.set('conway-presenter-token',r.presenterToken);const u=new URL(location.origin+'/');u.searchParams.set('session',id);u.searchParams.set('role','moderator');history.replaceState(null,'',u.href);init('moderator');update(r.state);subscribeSession();}
 catch(e){error(e);if(recover)status('Erneuter Start fehlgeschlagen');}finally{btn.disabled=false;}}
async function joinSession(code,asModerator=false){try{code=code.trim().toLowerCase();if(!/^[a-f0-9]{16}$/.test(code))throw Error('Bitte einen gültigen Sitzungscode eingeben.');const s=await api('/api/sessions/'+code);id=code;token=asModerator?(storage.get('conway-token-'+id)||''):'';init(token?'moderator':'viewer');update(s);subscribeSession();}catch(e){if(e.status===404&&asModerator&&storage.get('conway-token-'+code)){await startOnline(true);return;}error(e);}}
$('create').onclick=()=>startOnline();$('join').onsubmit=e=>{e.preventDefault();joinSession($('code').value);};$('offline').onclick=()=>{closeStreams();init('offline');update(Life.seed());};
const controlsIds=['run','step','reset','clear','speed','reroll'];
function controls(){const disabled=!state||busy||!connected;for(const id of controlsIds)$(id).disabled=disabled;for(const b of $('levels').children)b.disabled=disabled;for(const b of $('patterns').children)b.disabled=disabled;if(state)$('step').disabled=disabled||state.running;}
function update(s){if(!s)return;const changedLevel=state?.name!==s.name;if(changedLevel){zoom=1;panX=panY=0;}state=s;$('waitingPanel').hidden=true;
 $('levelLabel').textContent=Life.levels[s.name]?.label||s.name;$('gen').textContent=s.generation.toLocaleString('de-DE');$('pop').textContent=s.population.toLocaleString('de-DE');$('size').textContent=s.size+' × '+s.size;
 $('speed').min=s.name==='final'?3:1;$('speed').max=s.name==='final'?7:21;$('speed').value=s.speed;$('speedValue').textContent=s.speed+' Gen/s';$('run').textContent=s.running?'Pause':'Start';
 $('ruleHint').hidden=mode==='viewer';if(mode!=='viewer')$('ruleHint').textContent=`B${s.birth??3}/S${s.surviveMin??2}${s.surviveMax??3} · Feste Ränder${s.aging?' · Zellalter':''}`;
 for(const b of $('levels').children)b.classList.toggle('active',b.dataset.name===s.name);
 if(changedLevel){brush='cell';renderPatterns();}
 $('reroll').hidden=s.name!=='random';$('directorNote').textContent=Life.levels[s.name]?.note||'';controls();draw();}
function restartLocal(){clearInterval(localClock);if(state.running)localClock=setInterval(()=>update(Life.next(state)),1000/state.speed);}
async function send(c){if(!state||mode==='viewer'||busy||!connected)return;$('error').textContent='';if(mode==='offline'){try{update(Life.command(state,c));restartLocal();}catch(e){error(e);}return;}busy=true;controls();try{const s=await api('/api/sessions/'+id+'/command',c,token);update(s);}catch(e){error(e);}finally{busy=false;controls();}}
$('run').onclick=()=>send({type:'run',value:!state.running});$('step').onclick=()=>send({type:'step'});$('reset').onclick=()=>send({type:'seed',name:state.name});$('clear').onclick=()=>send({type:'clear'});
$('speed').oninput=()=>{$('speedValue').textContent=$('speed').value+' Gen/s';};$('speed').onchange=()=>send({type:'speed',value:+$('speed').value});$('reroll').onclick=()=>send({type:'seed',name:'random',newRandom:true});
for(const [key,l]of Object.entries(Life.levels)){if(l.hidden)continue;const btn=document.createElement('button');btn.dataset.name=key;btn.textContent=l.label;btn.title=l.note||'';btn.onclick=()=>send({type:'seed',name:key});$('levels').append(btn);}
function renderPatterns(){const box=$('patterns');box.replaceChildren();const groups={rules:['cell','block','beehive','blinker','beacon'],glider:['cell','glider','block','knall'],gun:['cell','glider','block','gun'],random:['cell','block','glider'],final:['cell'],emblem:['cell']};for(const key of groups[state?.name]||['cell']){const p=Life.patterns[key],b=document.createElement('button');b.dataset.pattern=key;b.textContent=p.label;b.classList.toggle('active',key===brush);b.onclick=()=>{brush=key;renderPatterns();};box.append(b);}controls();}
const board=$('board');let layout=null;
function ageColor(age,light){const t=Math.min(Math.max(age-1,0)/64,1),a=light?[25,49,44]:[245,249,247],b=[244,183,47],c=[222,62,48];const u=t<.48?t/.48:(t-.48)/.52,from=t<.48?a:b,to=t<.48?b:c;return `rgb(${from.map((v,i)=>Math.round(v+(to[i]-v)*u)).join(',')})`;}
function draw(){if(!state||!board||board.getBoundingClientRect().width===0)return;const rect=board.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2),w=Math.max(1,Math.round(rect.width*dpr)),h=Math.max(1,Math.round(rect.height*dpr));if(board.width!==w||board.height!==h){board.width=w;board.height=h;}const c=board.getContext('2d'),sty=getComputedStyle(document.documentElement),dead=sty.getPropertyValue('--dead').trim(),alive=sty.getPropertyValue('--alive').trim(),grid=sty.getPropertyValue('--grid').trim(),light=document.documentElement.dataset.theme==='light';c.fillStyle=dead;c.fillRect(0,0,w,h);const n=state.size,cell=Math.min(w,h)/n*zoom;clampPan(w,h,cell*n,dpr);const ox=(w-cell*n)/2+panX*dpr,oy=(h-cell*n)/2+panY*dpr;layout={ox,oy,cell,dpr,w,h};let previousColor='';for(let i=0;i<state.cells.length;i++){if(!state.cells[i])continue;const x=i%n,y=Math.floor(i/n);if(ox+(x+1)*cell<0||oy+(y+1)*cell<0||ox+x*cell>w||oy+y*cell>h)continue;const color=state.aging?ageColor(state.ages?.[i]||1,light):alive;if(color!==previousColor){c.fillStyle=color;previousColor=color;}const gap=cell>=12?Math.min(cell*.08,2):0;c.fillRect(ox+x*cell+gap,oy+y*cell+gap,Math.max(0,cell-2*gap),Math.max(0,cell-2*gap));}
 if(cell>=7){c.strokeStyle=grid;c.lineWidth=1;c.beginPath();for(let i=0;i<=n;i++){const x=ox+i*cell,y=oy+i*cell;c.moveTo(x,oy);c.lineTo(x,oy+n*cell);c.moveTo(ox,y);c.lineTo(ox+n*cell,y);}c.stroke();}
 // The initial cell in the finale would otherwise be only 3–8 screen pixels wide on tablets.
 if(state.name==='final'&&state.generation===0&&state.population===1){const index=state.cells.indexOf(1);if(index>=0){const x=index%n,y=Math.floor(index/n),cx=ox+(x+.5)*cell,cy=oy+(y+.5)*cell;c.beginPath();c.arc(cx,cy,Math.max(12,cell*2.5),0,Math.PI*2);c.strokeStyle=light?'#a06b08':'#eec66b';c.lineWidth=2;c.stroke();}}
 $('zoomReset').textContent=Math.round(zoom*100)+' %';}
// Die Kameraposition gehört nur zu diesem Browser – niemals zum synchronisierten Zellzustand.
function clampPan(w,h,worldWidth,dpr){
 const horizontal=Math.max(0,(worldWidth-w)/(2*dpr));
 const vertical=Math.max(0,(worldWidth-h)/(2*dpr));
 panX=Math.max(-horizontal,Math.min(horizontal,panX));
 panY=Math.max(-vertical,Math.min(vertical,panY));
}
function panBy(dx,dy){if(!state||!layout||zoom<=1)return;panX+=dx;panY+=dy;draw();}
function zoomAt(value,clientX,clientY){
 if(!state||!layout)return;
 const target=Math.max(1,Math.min(4,value));
 const rect=board.getBoundingClientRect(),dpr=layout.dpr;
 const px=(clientX-rect.left)*dpr,py=(clientY-rect.top)*dpr;
 const cellBefore=layout.cell,worldX=(px-layout.ox)/cellBefore,worldY=(py-layout.oy)/cellBefore;
 zoom=target;
 const cellAfter=Math.min(layout.w,layout.h)/state.size*zoom,worldSize=cellAfter*state.size;
 panX=(px-(layout.w-worldSize)/2-worldX*cellAfter)/dpr;
 panY=(py-(layout.h-worldSize)/2-worldY*cellAfter)/dpr;
 draw();
}
function setZoom(z){if(!state||!layout)return;const rect=board.getBoundingClientRect();zoomAt(z,rect.left+rect.width/2,rect.top+rect.height/2);}
$('zoomIn').onclick=()=>setZoom(zoom*1.3);
$('zoomOut').onclick=()=>setZoom(zoom/1.3);
$('zoomReset').onclick=()=>{zoom=1;panX=panY=0;draw();};
const activeTouches=new Map();
function touchMid(a,b){return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,distance:Math.hypot(b.x-a.x,b.y-a.y)};}
board.oncontextmenu=e=>e.preventDefault();
board.onpointerdown=e=>{
 if(mode==='viewer'){
  if(!state)return;
  e.preventDefault();
  activeTouches.set(e.pointerId,{x:e.clientX,y:e.clientY});
  board.setPointerCapture?.(e.pointerId);
  return;
 }
 if(!state||state.running||!layout||e.pointerType==='touch'&&!e.isPrimary)return;
 const r=board.getBoundingClientRect(),x=Math.floor(((e.clientX-r.left)*layout.dpr-layout.ox)/layout.cell),y=Math.floor(((e.clientY-r.top)*layout.dpr-layout.oy)/layout.cell);
 if(x<0||y<0||x>=state.size||y>=state.size)return;
 if(brush==='cell')send({type:'toggle',index:y*state.size+x});
 else send({type:'stamp',pattern:brush,x,y,remove:e.button===2});
};
board.onpointermove=e=>{
 if(mode!=='viewer'||!activeTouches.has(e.pointerId)||!layout)return;
 e.preventDefault();
 const before=new Map(activeTouches),previous=before.get(e.pointerId);
 activeTouches.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(activeTouches.size===1){
  panBy(e.clientX-previous.x,e.clientY-previous.y);
 }else{
  const ids=[...activeTouches.keys()].slice(0,2);
  const oldPair=touchMid(before.get(ids[0]),before.get(ids[1]));
  const newPair=touchMid(activeTouches.get(ids[0]),activeTouches.get(ids[1]));
  panBy(newPair.x-oldPair.x,newPair.y-oldPair.y);
  if(oldPair.distance>1&&newPair.distance>1)zoomAt(zoom*newPair.distance/oldPair.distance,newPair.x,newPair.y);
 }
};
function releaseTouch(e){activeTouches.delete(e.pointerId);}
board.onpointerup=releaseTouch;
board.onpointercancel=releaseTouch;
board.onlostpointercapture=releaseTouch;
if(typeof ResizeObserver!=='undefined')new ResizeObserver(draw).observe(board);else window.addEventListener('resize',draw);
document.addEventListener('keydown',e=>{if(mode==='viewer'||!state||e.altKey||e.ctrlKey||e.metaKey||['INPUT','TEXTAREA','BUTTON'].includes(document.activeElement?.tagName))return;if(e.code==='Space'){e.preventDefault();send({type:'run',value:!state.running});}else if(e.code==='KeyN'&&!state.running){send({type:'step'});}else if(e.code.startsWith('Digit')){const i=+e.code.slice(5)-1,key=['rules','glider','gun','random','emblem','final'][i];if(key)send({type:'seed',name:key});}});
if(offlineFile){$('create').hidden=true;$('join').hidden=true;init('offline');update(Life.seed());}else if(location.pathname==='/live'){init('viewer');waiting();subscribeViewer();}else{const params=new URLSearchParams(location.search);if(params.has('session'))joinSession(params.get('session'),params.get('role')==='moderator');}
