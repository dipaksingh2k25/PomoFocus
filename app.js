const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const hrs=m=>`${Math.floor(m/60)}h ${Math.round(m%60)}m`;
const PAGES={dashboard:['◫','Dashboard'],tasks:['☑','My Tasks'],timer:['◷','Focus Timer'],calendar:['▦','Calendar'],analytics:['▥','Analytics'],settings:['⚙','Settings']};
let page='dashboard',day=iso(),month=new Date(),taskDay=iso();

const btn=(act,label,arg='',cls='')=>`<button class="${cls}" data-act="${act}" data-arg="${arg}">${label}</button>`;
const card=(title,body)=>`<section class="card"><h2>${title}</h2>${body}</section>`;
const stat=(label,v)=>`<div class="card"><div class="mute">${label}</div><div class="big">${v}</div></div>`;
const opts=(list,sel)=>list.map(([v,l])=>`<option value="${v}" ${v===sel?'selected':''}>${esc(l)}</option>`).join('');
const taskSelect=()=>`<select data-change="pick" aria-label="Task to track">${opts([['','No task'],...db.tasks.filter(t=>t.status!=='Completed').map(t=>[t.id,t.title])],T().task)}</select>`;
const taskList=list=>list.map(t=>`<div class="item"><div style="flex:1 1 220px"><b>${esc(t.title)}</b> <span class="${t.priority}">${t.priority}</span>
<div class="mute">${esc(t.desc)}<br>${t.status}, ${t.pct}% done. Spent ${hrs(spent(t.id))} of ${hrs(t.est)}. Due ${t.date}</div><progress max="100" value="${t.pct}"></progress></div>
<div class="row">${t.status!=='Completed'?btn('done','Done',t.id)+btn('focus','Focus',t.id)+btn('carry','Move to next day',t.id):''}${btn('copy','Copy to next day',t.id)}${btn('time','Log time',t.id)}${btn('edit','Edit',t.id)}${btn('del','Delete',t.id)}</div></div>`).join('')||'<p class="mute">Nothing here yet. Add a task to get started.</p>';
const logList=list=>list.map(l=>`<div class="item"><span>${esc(l.title)}<br><span class="mute">${l.date}, ${l.min} min, ${l.type==='focus'?'focus session':'manual record'}${l.pct!=null?`, ${l.pct}%`:''}</span></span><span class="row">${btn('record','Edit',l.id)}${btn('delLog','Delete',l.id)}</span></div>`).join('')||'<p class="mute">No time recorded.</p>';
const bars=data=>{const max=Math.max(1,...data.map(d=>d[1]));return `<div class="bars">${data.map(([l,m])=>`<div title="${hrs(m)}">${m?(m/60).toFixed(1):''}<i style="height:${m/max*75}%"></i>${l}</div>`).join('')}</div>`};
const lastDays=n=>Array.from({length:n},(_,i)=>addDays(i-n+1));
const sum=ds=>ds.reduce((s,d)=>s+minutesOn(d),0);
const week=()=>bars(lastDays(7).map(d=>[new Date(d+'T12:00').toLocaleDateString('en',{weekday:'short'}),minutesOn(d)]));

const views={
dashboard(){const today=iso(),list=tasksOn(today);return `<h1>${new Date().toLocaleDateString('en',{weekday:'long',month:'long',day:'numeric'})}</h1>
<div class="grid">${stat('Worked today',hrs(minutesOn(today)))}${stat('Completed today',doneOn(today))}${stat('Pending tasks',db.tasks.filter(t=>t.status!=='Completed').length)}${stat('Productivity today',score(today)+'%')}
<a class="card" href="#timer" style="color:inherit;text-decoration:none"><div class="mute">Timer: ${MODES[T().mode][0]}</div><div class="big state"></div></a></div>
${card("Today’s tasks",btn('add','Add task',today,'pri')+taskList(list))}${card(`This week: ${hrs(sum(lastDays(7)))}`,week())}`},
tasks(){const list=taskDay==='all'?db.tasks:db.tasks.filter(t=>t.date===taskDay),old=db.tasks.filter(t=>t.date<iso()&&t.status!=='Completed').length;
return `<h1>My tasks</h1><div class="row">${btn('tab','Today',iso(),taskDay===iso()?'pri':'')}${btn('tab','Tomorrow',addDays(1),taskDay===addDays(1)?'pri':'')}${btn('tab','All','all',taskDay==='all'?'pri':'')}<input type="date" data-change="tab" value="${taskDay==='all'?'':taskDay}">${btn('add','Add task',taskDay==='all'?iso():taskDay,'pri')}${old?btn('carryAll',`Move ${old} unfinished to today`):''}</div>${card('Tasks',taskList(list))}`},
timer(){return `<h1>Focus timer</h1><section class="card center"><div class="row">${Object.entries(MODES).map(([k,m])=>btn('mode',m[0],k,T().mode===k?'pri':'')).join('')}</div>
<div class="ring"><div class="tm"></div></div><div class="row">${btn('toggle','','','pri go')}${btn('reset','Reset')}${btn('finish','Finish and save')}${btn('min','Minimize')}</div>
<p class="row">${taskSelect()}<label>Custom minutes <input type="number" min="1" max="600" style="width:80px" data-change="custom" value="${db.settings.custom}"></label><label><input type="checkbox" data-change="auto" ${db.settings.auto?'checked':''}> Start next session automatically</label></p></section>
${card(`Session history (today: ${hrs(logsOn(iso()).filter(l=>l.type==='focus').reduce((s,l)=>s+l.min,0))})`,logList(db.logs.filter(l=>l.type==='focus').sort((a,b)=>b.at-a.at).slice(0,20)))}`},
calendar(){const y=month.getFullYear(),m=month.getMonth();let cells=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d=>`<span class="mute">${d}</span>`).join('')+'<span></span>'.repeat(new Date(y,m,1).getDay());
for(let i=1;i<=new Date(y,m+1,0).getDate();i++){const d=iso(new Date(y,m,i)),min=minutesOn(d),n=doneOn(d);cells+=`<button class="${min||n?'has':''} ${d===day?'sel':''}" data-act="day" data-arg="${d}"><b>${i}</b><br>${min?(min/60).toFixed(1)+'h':''}<br>${n?'✓'+n:''}</button>`}
return `<h1>Calendar and records</h1><section class="card"><div class="row">${btn('month','‹',-1)}<b>${month.toLocaleDateString('en',{month:'long'})}</b><input type="number" data-change="year" value="${y}" style="width:90px" aria-label="Year">${btn('month','›',1)}</div><div class="cal">${cells}</div></section>
${card(`${day}: ${hrs(minutesOn(day))}, ${doneOn(day)} completed, ${score(day)}%`,`<div class="row">${btn('record','Add past record','','pri')}${btn('add','Add task',day)}</div>${logList(logsOn(day))}<h2>Tasks</h2>${taskList(tasksOn(day))}`)}`},
analytics(){const all=db.logs.reduce((s,l)=>s+l.min,0),done=db.tasks.filter(t=>t.status==='Completed').length,by={},wd=Array(7).fill(0),per={};
db.logs.forEach(l=>{by[l.title]=(by[l.title]||0)+l.min;wd[new Date(l.date+'T12:00').getDay()]+=l.min;per[l.date]=(per[l.date]||0)+l.min});
const weeks=Array.from({length:8},(_,i)=>{const end=addDays((i-7)*7);return[end.slice(5),sum(Array.from({length:7},(_,j)=>addDays(-j,end)))]});
const heat=lastDays(182),pad=new Date(heat[0]+'T12:00').getDay();
return `<h1>Analytics</h1><div class="grid">${stat('This week',hrs(sum(lastDays(7))))}${stat('Last 30 days',hrs(sum(lastDays(30))))}${stat('Total focus time',hrs(db.logs.filter(l=>l.type==='focus').reduce((s,l)=>s+l.min,0)))}${stat('Completed / pending',`${done} / ${db.tasks.length-done}`)}</div>
${card('Daily hours, last 14 days',bars(lastDays(14).map(d=>[d.slice(8),minutesOn(d)])))}${card('Weekly trend (week ending)',bars(weeks))}${card('Hours by weekday',bars(['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map((d,i)=>[d,wd[i]])))}
${card('Most productive days',Object.entries(per).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([d,m])=>`<div class="item"><span>${d}</span><b>${hrs(m)}</b></div>`).join(''))}
${card('Last 26 weeks',`<div class="heat">${'<span></span>'.repeat(pad)}${heat.map(d=>{const m=minutesOn(d);return `<i title="${d}: ${hrs(m)}" style="${m?`background:var(--accent);opacity:${Math.min(1,.25+m/240)}`:''}"></i>`}).join('')}</div>`)}
${card('Time by task',Object.entries(by).sort((a,b)=>b[1]-a[1]).slice(0,10).map(([t,m])=>`<div class="item"><span>${esc(t)}</span><span>${hrs(m)}</span></div><progress max="${all}" value="${m}"></progress>`).join(''))}`},
settings(){return `<h1>Settings</h1>${card('Appearance',btn('theme','Switch light or dark theme'))}
${card('Backup and restore',`<p class="mute">Your data stays in this browser only. Export a backup regularly.</p><div class="row">${btn('export','Export JSON','','pri')}<label class="btn">Import and merge<input type="file" accept=".json" data-change="merge" hidden></label><label class="btn">Import and replace<input type="file" accept=".json" data-change="replace" hidden></label></div>`)}
${card('Sample data',btn('clear','Remove sample data'))}`}
};

function render(){
  document.documentElement.dataset.theme=db.settings.theme;
  document.body.classList.toggle('slim',db.slim);
  $('#nav').innerHTML=Object.entries(PAGES).map(([k,[i,l]])=>`<a href="#${k}" class="${k===page?'on':''}">${i}<span>${l}</span></a>`).join('')+btn('slim','⇔<span>Collapse</span>');
  $('#view').innerHTML=views[page]();
  drawFloat();drawPip();tick();
}
function drawFloat(){
  const f=db.float,el=$('#float'),t=T();
  el.hidden=canPop()||page==='timer'||!(f.min||t.run||started());
  if(el.hidden)return;
  el.style.width=Math.min(f.w,innerWidth-10)+'px';
  el.innerHTML=widget(f.size,false);
  place();
}
function widget(size,out){const t=T();
  return `<div class="${out?'':'drag'}">⠿ ${MODES[t.mode][0]}</div><div class="tm"></div><div class="row">${btn('toggle','','','go')}${btn('restore','Full screen')}</div>
  ${size!=='compact'?`<div class="row">${btn('reset','Reset')}${btn('finish','Save')}</div>`:''}${size==='expanded'?taskSelect()+`<div class="row">${btn('mode','Focus','focus')}${btn('mode','Short','short')}${btn('mode','Long','long')}${btn('mode','Counter','count')}</div>`:''}
  <div class="row">${['compact','medium','expanded'].map((z,i)=>btn('size','SML'[i],z,size===z?'pri':'')).join('')}</div>${out?'':'<span class="grip">◢</span>'}`;
}
function drawPip(){
  if(!pip||pip.closed)return;
  pip.document.documentElement.dataset.theme=db.settings.theme;
  pip.document.body.className='pip';
  const task=db.tasks.find(x=>x.id===T().task),icon=path=>`<svg viewBox="0 0 24 24" fill="currentColor"><path d="${path}"/></svg>`;
  pip.document.body.innerHTML=`<aside id="float"><div class="top"><i></i><b>${MODES[T().mode][0]}</b><span>${task?esc(task.title):''}</span></div>
  <div class="bot"><div class="tm"></div><button class="pp" data-act="toggle" aria-label="${T().run?'Pause':'Start'}">${icon(T().run?'M7 5h4v14H7zM13 5h4v14h-4z':'M8 5v14l11-7z')}</button><button class="x" data-act="close" aria-label="Close">×</button></div></aside>`;
  pip.document.body.classList.toggle('on',T().run);
}
function place(){
  const el=$('#float'),f=db.float;
  el.style.left=Math.max(0,Math.min(f.x,innerWidth-el.offsetWidth))+'px';
  el.style.top=Math.max(0,Math.min(f.y,innerHeight-el.offsetHeight))+'px';
}
const all=q=>[document,...(pip&&!pip.closed?[pip.document]:[])].flatMap(d=>[...d.querySelectorAll(q)]);
function tick(){
  if(T().run&&!up()&&left()===0){complete();render();return}
  const s=left(),text=clock(s);
  all('.tm').forEach(e=>e.textContent=text);
  all('.go').forEach(e=>e.textContent=T().run?'Pause':started()?'Resume':'Start');
  document.querySelectorAll('.state').forEach(e=>e.textContent=T().run?'running':started()?'paused':'ready');
  $('.ring')?.style.setProperty('--p',(up()?(s%60)/60:1-s/T().dur)*100+'%');
  document.title=T().run?text+' · PomoFocus':'PomoFocus';
}

// Dialog form: fields are [name, label, type, value, options]
function form(title,fields,onSave){
  const d=$('#dlg');
  d.innerHTML=`<form method="dialog"><h2>${title}</h2>${fields.map(([n,l,type,v,o])=>`<label>${l}${type==='select'?`<select name="${n}">${opts(o.map(x=>[x,x]),v)}</select>`:type==='textarea'?`<textarea name="${n}">${esc(v)}</textarea>`:`<input name="${n}" type="${type}" value="${esc(v)}" ${type==='number'?'min="0"':''} ${n==='pct'?'max="100"':''} ${type==='textarea'?'':'required'}>`}</label>`).join('')}<div class="row"><button class="pri" value="ok">Save</button><button value="no" formnovalidate>Cancel</button></div></form>`;
  d.returnValue='';
  d.onclose=()=>{if(d.returnValue!=='ok')return;onSave(Object.fromEntries(new FormData(d.querySelector('form'))));save();render()};
  d.showModal();
}
function taskForm(t,date){
  form(t?'Edit task':'Add task',[['title','Title','text',t?.title||''],['desc','Description','textarea',t?.desc||''],['priority','Priority','select',t?.priority||'Medium',['High','Medium','Low']],['est','Estimated minutes','number',t?.est??25],['date','Due date','date',t?.date||date],['status','Status','select',t?.status||'Not Started',['Not Started','In Progress','Completed']],['pct','Completion %','number',t?.pct??0]],v=>{
    v.est=+v.est;v.pct=+v.pct;
    if(t&&v.status===t.status&&v.pct===100)v.status='Completed';
    if(v.status==='Not Started'&&v.pct>0&&(!t||t.status==='Not Started'))v.status=v.pct>=100?'Completed':'In Progress';
    if(v.status==='Completed')v.pct=100;else if(v.status==='Not Started')v.pct=0;else v.pct=Math.min(v.pct,99);
    v.done=v.status==='Completed'?(t?.done||(v.date<iso()?v.date:iso())):'';
    if(t)Object.assign(t,v);else db.tasks.push({id:uid(),created:iso(),...v});
  });
}
function recordForm(l){
  form(l?'Edit record':'Add past record',[['title','What did you do?','text',l?.title||''],['date','Date','date',l?.date||day],['min','Minutes spent','number',l?.min??30],['pct','Completion %','number',l?l.pct??0:100]],v=>{
    v.min=+v.min;v.pct=+v.pct;if(!l?.taskId)v.done=v.pct===100;
    if(l)Object.assign(l,v);else db.logs.push({id:uid(),type:'manual',taskId:'',at:Date.now(),...v});
  });
}
const task=id=>db.tasks.find(t=>t.id===id);
const next=t=>{t.date=addDays(1,t.date<iso()?addDays(-1):t.date)};

const acts={
  add:a=>taskForm(null,a),edit:a=>taskForm(task(a)),
  del:a=>{const t=task(a);if(!confirm(`Delete “${t.title}”? Recorded time stays in history.`))return;
    if(t.done)db.logs.push({id:uid(),type:'manual',taskId:'',title:t.title,date:t.done,min:0,pct:100,done:true,at:Date.now()});
    db.tasks=db.tasks.filter(x=>x!==t)},
  done:a=>Object.assign(task(a),{status:'Completed',pct:100,done:iso()}),
  carry:a=>next(task(a)),
  copy:a=>{const t=task(a),c={...t,id:uid(),demo:false,created:iso(),status:'Not Started',pct:0,done:''};next(c);
    if(db.tasks.some(x=>x.date===c.date&&x.title===c.title)&&!confirm(`“${c.title}” is already on ${c.date}. Copy it again?`))return;
    db.tasks.push(c);alert(`Copied to ${c.date}.`)},
  carryAll:()=>db.tasks.forEach(t=>{if(t.date<iso()&&t.status!=='Completed')t.date=iso()}),
  time:a=>{const t=task(a);form('Log time',[['min','Minutes spent','number',25],['date','Date','date',iso()]],v=>db.logs.push({id:uid(),type:'manual',taskId:t.id,title:t.title,date:v.date,min:+v.min,at:Date.now()}))},
  focus:a=>{T().task=a;location.hash='timer'},
  record:a=>recordForm(db.logs.find(l=>l.id===a)),
  delLog:a=>{if(confirm('Delete this record?'))db.logs=db.logs.filter(l=>l.id!==a)},
  tab:a=>taskDay=a||'all',day:a=>day=a,
  month:a=>month=new Date(month.getFullYear(),month.getMonth()+ +a,1),
  year:a=>month=new Date(+a||month.getFullYear(),month.getMonth(),1),
  mode:a=>{if(started()&&!confirm('Discard the current session?'))return;setMode(a)},
  reset:()=>setMode(T().mode),finish:finishEarly,
  toggle,close:()=>pip?.close(),
  pick:a=>T().task=a,
  custom:a=>{db.settings.custom=Math.min(600,Math.max(1,Math.round(+a)||25));if(T().mode==='custom')setMode('custom')},
  auto:(a,el)=>db.settings.auto=el.checked,
  min:()=>{autoOpen();db.float.min=true;location.hash='dashboard'},
  restore:()=>{db.float.min=false;location.hash='timer';if(pip){window.focus();pip.close()}},
  size:a=>{Object.assign(db.float,{size:a,w:{compact:170,medium:230,expanded:320}[a]});},
  slim:()=>db.slim=!db.slim,
  theme:()=>db.settings.theme=db.settings.theme==='dark'?'light':'dark',
  clear:()=>{if(!confirm('Remove all sample tasks and records?'))return;db.tasks=db.tasks.filter(x=>!x.demo);db.logs=db.logs.filter(x=>!x.demo)},
  export:()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(db,null,2)],{type:'application/json'}));a.download=`pomofocus-${iso()}.json`;a.click()}
};

async function importFile(el,replace){
  try{
    const data=JSON.parse(await el.files[0].text());
    if(!Array.isArray(data.tasks)||!Array.isArray(data.logs))throw 0;
    if(replace){
      if(!confirm('Replace ALL current data with this backup?'))return;
      db={...db,...data};
    }else for(const k of ['tasks','logs']){const have=new Set(db[k].map(x=>x.id));db[k].push(...data[k].filter(x=>!have.has(x.id)))}
    save();render();alert('Backup imported.');
  }catch(e){alert('That file is not a PomoFocus backup. Nothing was changed.')}
}

document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]');if(!b)return;
  acts[b.dataset.act](b.dataset.arg,b);save();render();
});
document.addEventListener('change',e=>{
  const el=e.target,a=el.dataset.change;if(!a)return;
  if(a==='merge'||a==='replace')return importFile(el,a==='replace');
  acts[a](el.value,el);save();render();
});
// Always-on-top window (Document Picture-in-Picture)
let pip=null,popFailed=false;
const canPop=()=>'documentPictureInPicture' in window&&!popFailed;
// Minimize opens the floating window where the browser supports it
function autoOpen(){if('documentPictureInPicture' in window){popFailed=false;popOut()}}
async function popOut(){
  if(!('documentPictureInPicture' in window))return alert('Pop out needs a recent Chrome or Edge on a computer.');
  if(pip&&!pip.closed)return;
  try{
    const w=await documentPictureInPicture.requestWindow({width:340,height:160});
    const css=w.document.createElement('link');css.rel='stylesheet';css.href=new URL('styles.css',location.href).href;
    w.document.head.append(css);
    w.document.addEventListener('click',e=>{
      const b=e.target.closest('[data-act]');if(!b)return;
      const a=b.dataset.act;
      if(a==='mode'){if(started())finishEarly();setMode(b.dataset.arg)} // dialogs can't open here, so save first
      else acts[a](b.dataset.arg,b);
      save();render();
    });
    w.document.addEventListener('change',e=>{const a=e.target.dataset.change;if(a){acts[a](e.target.value,e.target);save();render()}});
    w.addEventListener('pagehide',()=>{pip=null;db.float.min=false;save();drawFloat()});
    w.setInterval(tick,500);
    pip=w;drawFloat();drawPip();tick();
  }catch(e){popFailed=true;drawFloat();tick();alert('The floating window could not open: '+e.message)}
}
// Drag and resize the floating timer (mouse and touch)
$('#float').addEventListener('pointerdown',e=>{
  const grip=e.target.closest('.grip');if(!grip&&!e.target.closest('.drag'))return;
  e.preventDefault();
  const el=$('#float'),f=db.float,sx=e.clientX,sy=e.clientY,x=el.offsetLeft,y=el.offsetTop,w=el.offsetWidth;
  const move=m=>{
    if(grip){f.w=Math.max(150,Math.min(480,w+m.clientX-sx));el.style.width=f.w+'px'}
    else{f.x=x+m.clientX-sx;f.y=y+m.clientY-sy}
    place();
  };
  const up=()=>{removeEventListener('pointermove',move);removeEventListener('pointerup',up);removeEventListener('pointercancel',up);save()};
  addEventListener('pointermove',move);addEventListener('pointerup',up);addEventListener('pointercancel',up);
});
function route(){const h=location.hash.slice(1);page=PAGES[h]?h:'dashboard';render()}
addEventListener('hashchange',route);
addEventListener('resize',place);
addEventListener('storage',e=>{if(e.key===KEY){load();render()}});
document.addEventListener('visibilitychange',tick);
setInterval(tick,500);
route();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
