// One global timer, based on the clock time at which it ends.
const MODES={focus:['Focus',25],short:['Short break',5],long:['Long break',15],custom:['Custom',0],count:['Counter',0]};
const T=()=>db.timer;
const up=()=>T().mode==='count'; // counts up; "end" holds the start time
const left=()=>!T().run?T().left:up()?Math.floor((Date.now()-T().end)/1000):Math.max(0,Math.ceil((T().end-Date.now())/1000));
const elapsed=()=>up()?left():T().dur-left();
const started=()=>elapsed()>0;
const clock=s=>String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
const isWork=()=>['focus','custom','count'].includes(T().mode);

function setMode(m){
  const sec=m==='count'?0:(m==='custom'?db.settings.custom:MODES[m][1])*60;
  Object.assign(T(),{mode:m,dur:sec,left:sec,run:false,end:0});save();
}
function toggle(){
  const t=T();
  if(t.run){t.left=left();t.run=false}
  else{t.end=Date.now()+(up()?-1:1)*t.left*1000;t.run=true}
  save();
}
function record(sec,when){
  const id='f'+when;
  if(!isWork()||sec<60||db.logs.some(l=>l.id===id))return;
  const task=db.tasks.find(x=>x.id===T().task);
  db.logs.push({id,date:iso(new Date(when)),taskId:task?task.id:'',title:task?task.title:'Focus session',min:Math.round(sec/60),type:'focus',at:when});
  if(task&&task.status==='Not Started')task.status='In Progress';
}
function finishEarly(){record(elapsed(),Date.now());setMode(T().mode)}
function complete(){
  const t=T(),work=isWork();
  record(t.dur,t.end);
  if(work)t.count++;
  setMode(work?(t.count%4?'short':'long'):'focus');
  if(db.settings.auto)toggle();
  try{const a=new AudioContext(),o=a.createOscillator();o.connect(a.destination);o.start();o.stop(a.currentTime+.4)}catch(e){}
}
