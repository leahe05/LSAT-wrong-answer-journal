// Google Calendar: keeps the week planner and a separate "LSAT journal" calendar in step.
// The permission only covers calendars this app made, so it never sees anyone's other events.
const G_ID='285266790665-81jpnig3jt9jvh2ak6i706uc84944q30.apps.googleusercontent.com';
const G_SCOPE='https://www.googleapis.com/auth/calendar.app.created',G_API='https://www.googleapis.com/calendar/v3/calendars';
window.startCalendar=({S,all,conf,put,del,draw,toast,esc,add,today,hm,$,ui,A,isReady})=>{
let gTok=null,gBusy=false,gAgain=false,gOwn=false,gT,gDirty=false,gErr='',gLast=0;
try{gTok=JSON.parse(sessionStorage.getItem('lsat-gtok'))}catch{}
const gOn=()=>conf().gcal||null,gLive=()=>gTok&&gTok.u===window.fbUser?.email&&gTok.exp>Date.now()+60000,gZone=()=>Intl.DateTimeFormat().resolvedOptions().timeZone;
const gScript=()=>{if(G_ID&&!document.getElementById('gsi')){const s=document.createElement('script');s.id='gsi';s.src='https://accounts.google.com/gsi/client';s.async=true;document.head.append(s)}};
function gBar(){if(!G_ID)return'';gScript();const g=gOn();
  if(!g)return'<div class="gbar"><button class="b" data-a="gconnect">Connect Google Calendar</button><span class="sm soft">Your plan shows up next to everything else you have on.</span></div>';
  const m=gBusy?'Syncing with Google Calendar…':gErr||(gLive()&&!gDirty?'In your Google Calendar':gDirty?'You have changes that aren’t in Google Calendar yet':'Connected to Google Calendar');
  return`<div class="gbar"><span${gErr?' style="color:var(--red)"':''}>${esc(m)}</span><button class="b" data-a="gconnect" ${gBusy?'disabled':''}>Sync now</button><a class="ln" href="https://calendar.google.com/calendar/r" target="_blank" rel="noopener">Open it</a><button class="ln" data-a="goff">Disconnect</button></div>`}
const gPaint=()=>{const b=document.querySelector('.gbar');if(b)b.outerHTML=gBar()};
function gAsk(then){const o=window.google?.accounts?.oauth2;if(!o)return toast('Google is still loading. Try again in a second.');
  const fail=m=>{gErr='';gPaint();if(m)toast(m)};
  o.initTokenClient({client_id:G_ID,scope:G_SCOPE,login_hint:window.fbUser?.email,prompt:'',callback:r=>{if(r.error)return fail('Google Calendar didn’t connect. Try again.');if(!o.hasGrantedAllScopes(r,G_SCOPE))return fail('Tick the calendar box in the Google window so your plan can show up there.');gTok={u:window.fbUser?.email,t:r.access_token,exp:Date.now()+r.expires_in*1000};try{sessionStorage.setItem('lsat-gtok',JSON.stringify(gTok))}catch{}then()},
    error_callback:e=>fail(e.type==='popup_failed_to_open'?'Your browser blocked the Google window. Allow pop-ups for this site and try again.':e.type==='popup_closed'?'':'Google Calendar didn’t connect. Try again.')}).requestAccessToken()}
async function gCall(path,method='GET',body){const r=await fetch(G_API+path,{method,headers:{Authorization:'Bearer '+gTok.t,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});
  if(r.status===204)return{};const j=await r.json().catch(()=>({}));if(!r.ok){const e=Error(j.error?.message||r.status);e.status=r.status;e.reason=j.error?.errors?.[0]?.reason||j.error?.status;throw e}return j}
// ---- turning a task into an event and back
const gHex=s=>'lsat'+[...new TextEncoder().encode(s)].map(b=>b.toString(16).padStart(2,'0')).join('');
const gKey=k=>k.ge||gHex(k.id),gName=k=>k.text||k.kind||'Study';
const gSig=k=>[gName(k),k.date,k.time||'',k.time?Math.max(5,+k.mins||30):'',k.done?1:0].join('|');
const gAdd=(d,t,m)=>{const x=new Date(Date.UTC(+d.slice(0,4),d.slice(5,7)-1,+d.slice(8),+t.slice(0,2),+t.slice(3,5)+m));return x.toISOString().slice(0,19)};
function gEvent(k,z){const t=k.time,w=t?{start:{dateTime:`${k.date}T${t.slice(0,5)}:00`,timeZone:z},end:{dateTime:gAdd(k.date,t,Math.max(5,+k.mins||30)),timeZone:z}}:{start:{date:k.date},end:{date:add(k.date,1)}};
  return{summary:(k.done?'✓ ':'')+gName(k),description:[k.text?k.kind:'',!t&&k.mins?hm(+k.mins):'','From your LSAT journal'].filter(Boolean).join('\n'),status:'confirmed',transparency:t?'opaque':'transparent',...w,extendedProperties:{private:{h:gSig(k),z}}}}
function gRead(e){const s=e.start||{},n=e.summary||'Study',o={text:n.replace(/^✓ /,''),done:n.startsWith('✓ '),date:s.date||s.dateTime.slice(0,10),time:s.date?'':s.dateTime.slice(11,16)};if(!s.date)o.mins=Math.round((new Date(e.end.dateTime)-new Date(s.dateTime))/60000);return o}
const gGone=()=>{try{return JSON.parse(localStorage.getItem('lsat-gdel'))||[]}catch{return[]}};
const gPut=(...a)=>{gOwn=true;try{put(...a)}finally{gOwn=false}},gDel=(...a)=>{gOwn=true;try{del(...a)}finally{gOwn=false}};
async function gSend(c,key,ev){const p=`/${c}/events/`;try{await gCall(p+key,'PUT',ev)}catch(e){if(e.status!==404)throw e;await gCall(p.slice(0,-1),'POST',{...ev,id:key})}}
async function gSync(){if(!G_ID||!isReady())return;if(gBusy){gAgain=true;return}if(!gLive()){gDirty=true;gPaint();return}
  gBusy=true;gErr='';gDirty=false;gPaint();let moved=0;
  try{const z=gZone();let g=gOn();if(g?.id)try{await gCall('/'+encodeURIComponent(g.id))}catch(e){if(e.status!==404&&e.status!==410)throw e;g=null}
    if(!g?.id){const n=await gCall('','POST',{summary:'LSAT journal',description:'Your study plan from LSAT journal.',timeZone:z});g={id:n.id,z};gPut('settings','main',{gcal:g},!S.settings.has('main'))}
    const c=encodeURIComponent(g.id),old=g.z||z,from=add(today(),-14),seen=new Map();let pg='';
    do{const r=await gCall(`/${c}/events?showDeleted=true&singleEvents=true&maxResults=2500&timeMin=${from}T00:00:00Z&timeZone=${encodeURIComponent(old)}${pg?'&pageToken='+encodeURIComponent(pg):''}`);(r.items||[]).forEach(e=>seen.set(e.id,e));pg=r.nextPageToken}while(pg);
    const mine=gGone(),td=conf().testDate,T='lsat0test',byKey=new Map(all('tasks').map(k=>[gKey(k),k]));
    for(const[id,e]of seen){if(id===T||e.recurringEventId)continue;const h=e.extendedProperties?.private?.h,k=byKey.get(id);
      if(e.status==='cancelled'){if(k&&k.gs&&!mine.includes(id)){gDel('tasks',k.id);byKey.delete(id);moved++}continue}
      if(!k){if(h!=null||id.startsWith('lsat')){await gCall(`/${c}/events/${id}`,'DELETE').catch(x=>{if(x.status!==410&&x.status!==404)throw x});mine.push(id)}else{const o={...gRead(e),kind:'Drill',ge:id},n={...o,id:'g'+id.replace(/\W/g,'')};if(o.date>=from){gPut('tasks',n.id,{...o,mins:o.mins||0},true);byKey.set(id,S.tasks.get(n.id));moved++}}continue}
      // moved or renamed in Google, and not touched here since: take Google's version
      const r=gRead(e),now=gSig({...k,...r});if(h!=null&&now!==h&&gSig(k)===h){if(!k.text&&r.text===k.kind)delete r.text;gPut('tasks',k.id,r);byKey.set(id,S.tasks.get(k.id));moved++}}
    for(const[key,k]of byKey){if(k.date<from)continue;const p=seen.get(key)?.extendedProperties?.private,dead=seen.get(key)?.status==='cancelled';if(!p||dead||p.h!==gSig(k)||p.z!==z){await gSend(c,key,gEvent(k,z));const i=mine.indexOf(key);if(i>=0)mine.splice(i,1)}if(!k.gs)gPut('tasks',k.id,{gs:1})}
    const te=seen.get(T),live=te&&te.status!=='cancelled';if(td&&td>=from){if(!live||te.start?.date!==td)await gSend(c,T,{summary:'LSAT test day',status:'confirmed',start:{date:td},end:{date:add(td,1)},reminders:{useDefault:false,overrides:[{method:'popup',minutes:720}]}})}else if(live)await gCall(`/${c}/events/${T}`,'DELETE');
    if(old!==z){await gCall('/'+c,'PATCH',{timeZone:z});gPut('settings','main',{gcal:{...gOn(),z}})}
    try{localStorage.setItem('lsat-gdel',JSON.stringify(mine.slice(-300)))}catch{}gLast=Date.now()
  }catch(e){console.warn(e);gDirty=true;if(e.status===401){gTok=null;try{sessionStorage.removeItem('lsat-gtok')}catch{}}else gErr=/accessNotConfigured|SERVICE_DISABLED|PERMISSION_DENIED/.test(e.reason||'')?'The calendar isn’t switched on for this site yet.':navigator.onLine?'Google Calendar didn’t sync. Try again in a minute.':'You’re offline. Sync again when you’re back.'}
  gBusy=false;if(ui.view==='week'){if(moved&&!$('dlg').open)draw();else gPaint()}if(gAgain){gAgain=false;gTouch()}}
function gTouch(){if(!G_ID||gOwn||!gOn())return;if(gBusy){gAgain=true;return}if(!gLive()){gDirty=true;return}clearTimeout(gT);gT=setTimeout(gSync,1500)}
Object.assign(A,{gconnect(){if(gLive())gSync();else gAsk(()=>{if(!gOn())put('settings','main',{gcal:{id:''}},!S.settings.has('main'));gSync()})},
  goff(){clearTimeout(gT);if(gTok)try{google.accounts.oauth2.revoke(gTok.t)}catch{}gTok=null;gErr='';gDirty=false;try{sessionStorage.removeItem('lsat-gtok')}catch{}put('settings','main',{gcal:null});draw();toast('Disconnected. Your LSAT journal calendar stays in Google until you delete it there.')}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&ui.view==='week'&&gOn()&&gLive()&&Date.now()-gLast>60000)gSync()});
Object.assign(window,{gBar,gTouch,gSync});
};
