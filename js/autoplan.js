// Auto-plan: puts retests on the week by itself, on the days and at the time the person picked.
// Each day's task is called rt-<date>. Once someone changes or deletes one, it's left alone.
window.startPlan=({S,all,conf,put,del,draw,toast,esc,add,today,pd,pl,mon,$,ui,A,dlg,testable,isReady})=>{
const isA=id=>/^rt-\d{4}-/.test(id),DAYS=14;let busy=false,tm;
const cfg=()=>({on:false,days:[0,1,2,3,4,5,6],time:'',max:10,skip:[],...(conf().auto||{})}),dow=d=>(pd(d).getDay()+6)%7;
const own=(...a)=>{const was=busy;busy=true;try{put(...a)}finally{busy=was}},cut=id=>{const was=busy;busy=true;try{del('tasks',id)}finally{busy=was}};
function plan(){if(!isReady())return;const c=cfg(),t=today();let ch=0;
  if(!c.on){all('tasks').filter(k=>isA(k.id)&&!k.own&&!k.done&&k.id.slice(3)>=t).forEach(k=>{cut(k.id);ch++});return ch}
  const due={};all('entries').filter(testable).forEach(e=>{const d=(e.due||'')<=t?t:e.due;due[d]=(due[d]||0)+1});
  all('tasks').filter(k=>isA(k.id)&&!k.own&&!k.done&&k.id.slice(3)<t).forEach(k=>{cut(k.id);ch++});
  let left=0;for(let i=0;i<DAYS;i++){const d=add(t,i),id='rt-'+d,k=S.tasks.get(id);left+=due[d]||0;
    if(!i&&k&&!k.done&&!left){own('tasks',id,{done:true});ch++;continue}
    if(k?.done)continue;if(k?.own){left=Math.max(0,left-(k.n||0));continue}
    const n=c.days.includes(dow(d))&&!c.skip.includes(d)?Math.min(left,c.max):0;left-=n;
    if(!n){if(k){cut(id);ch++}continue}
    const o={text:'Retest '+pl(n,'question'),kind:'Review misses',date:d,time:c.time,mins:Math.max(10,Math.ceil(n*2/5)*5),n};
    if(!k){own('tasks',id,{...o,done:false},true);ch++}else if(Object.keys(o).some(x=>o[x]!==k[x])){own('tasks',id,o);ch++}}
  return ch}
const touch=()=>{if(busy||!cfg().on)return;clearTimeout(tm);tm=setTimeout(()=>{if(plan()&&ui.view==='week'&&!$('dlg').open)draw()},400)};
Object.assign(window,{
  aTouch:touch,aOn:()=>cfg().on,isAuto:isA,
  // a change made by hand (or in Google Calendar) makes that task theirs
  aEdit(id,p){if(busy||!isA(id))return p;const k=S.tasks.get(id);return!k||['text','kind','date','time','mins'].some(x=>x in p&&p[x]!==k[x])?{...p,own:1}:p},
  aCut(k){if(busy||!k||!isA(k.id))return;const c=cfg(),d=k.id.slice(3);own('settings','main',{auto:{...c,skip:[...c.skip.filter(x=>x>=today()&&x!==d),d]}},!S.settings.has('main'));touch()},
  aBar:()=>`<button class="b" data-a="autoplan">Auto-plan retests${cfg().on?': on':''}</button>`,
  aStart:()=>{if(plan()&&ui.view==='week')draw()}});
A.autoplan=()=>{const c=cfg();dlg('Auto-plan retests',`<label class="sww"><input type="checkbox" id="a-on" ${c.on?'checked':''}><span>Put my retests on my week for me</span></label><p class="sm soft">When a question is due again, it gets added to the next day you picked. It updates as you go.</p>
  <fieldset class="chips"><legend>Days you want to retest</legend>${[0,1,2,3,4,5,6].map(i=>`<label><input type="checkbox" name="a-day" value="${i}" ${c.days.includes(i)?'checked':''}><span>${esc(pd(add(mon(today()),i)).toLocaleDateString(undefined,{weekday:'short'}))}</span></label>`).join('')}</fieldset>
  <div class="g2"><label>Time (optional)<input type="time" id="a-time" value="${esc(c.time)}"></label><label>Most questions a day<input type="number" id="a-max" min="1" max="100" value="${esc(c.max)}"></label></div>
  <p class="sm soft">You can still move, edit or delete any of them on your week. Ones you change stay how you left them.</p><div class="row"><button class="b p sp">Save</button></div>`,()=>{
    const days=[...document.querySelectorAll('[name=a-day]:checked')].map(x=>+x.value),on=$('a-on').checked;if(on&&!days.length){toast('Pick at least one day.');return false}
    const n={on,days:days.length?days:c.days,time:$('a-time').value,max:Math.min(100,Math.max(1,+$('a-max').value||10)),skip:on&&!c.on?[]:c.skip};put('settings','main',{auto:n},!S.settings.has('main'));plan();const any=all('tasks').some(k=>isA(k.id)&&!k.done&&k.date>=today());toast(!on?'Auto-plan is off.':any?'Your retests are on your week.':'It’s on. Your next retests will show up when they’re due.')})};
};
