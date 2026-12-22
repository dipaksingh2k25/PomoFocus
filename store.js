// Data layer: everything lives in one localStorage key.
const KEY='pomofocus.v1';
const iso=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const addDays=(n,from=iso())=>{const d=new Date(from+'T12:00');d.setDate(d.getDate()+n);return iso(d)};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const freshTimer=()=>({mode:'focus',dur:1500,left:1500,end:0,run:false,task:'',count:0});

function demo(){
  const db={tasks:[],logs:[],settings:{theme:'light',auto:false,custom:45},timer:freshTimer(),float:{x:20,y:20,w:230,size:'medium',min:false},slim:false};
  const task=(title,priority,day,status,pct,est)=>{const t={id:uid(),demo:true,title,desc:'Sample task',priority,est,status,pct,date:addDays(day),created:addDays(Math.min(day,0)),done:status==='Completed'?addDays(day):''};db.tasks.push(t);return t};
  const a=task('Plan the week','High',0,'Completed',100,30), b=task('Write project report','High',0,'In Progress',40,120);
  task('Reply to email','Low',0,'Not Started',0,25); task('Review study notes','Medium',1,'Not Started',0,50);
  const log=(t,day,min)=>db.logs.push({id:uid(),demo:true,date:addDays(day),taskId:t?t.id:'',title:t?t.title:'Sample deep work',min,type:'focus',at:Date.now()+day*864e5});
  log(a,0,25);log(b,0,50);
  for(let i=1;i<40;i++) if(i%6) log(null,-i,25*(1+(i*7)%9));
  return db;
}
let db, locked=false;
function load(){
  const raw=localStorage.getItem(KEY);
  if(!raw){db=demo();save();return}
  try{db=JSON.parse(raw)}catch(e){locked=true;db=demo();alert('Saved data could not be read. It has been left untouched and changes will not be saved.')}
}
function save(){
  if(locked)return;
  try{localStorage.setItem(KEY,JSON.stringify(db))}catch(e){alert('Could not save. Browser storage may be full or blocked. Export a backup now.')}
}
const tasksOn=d=>db.tasks.filter(t=>t.date===d||t.done===d);
const logsOn=d=>db.logs.filter(l=>l.date===d);
const minutesOn=d=>logsOn(d).reduce((s,l)=>s+l.min,0);
const spent=id=>db.logs.filter(l=>l.taskId===id).reduce((s,l)=>s+l.min,0);
const doneOn=d=>db.tasks.filter(t=>t.done===d).length+logsOn(d).filter(l=>l.done).length;
function score(d){
  const p=[...tasksOn(d).map(t=>t.pct),...logsOn(d).filter(l=>!l.taskId&&l.pct!=null).map(l=>l.pct)];
  return p.length?Math.round(p.reduce((a,b)=>a+b,0)/p.length):0;
}
load();
