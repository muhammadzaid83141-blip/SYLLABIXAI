'use strict';
/* ===== SYLLABIXAI upgrades: Exam Sprint, Mistake Notebook, SYLLBOT photo,
   Offline Pack, Share Progress Card, global search + UI polish ===== */
const PAGE_LABELS={home:'Home',dash:'Dashboard',syllbot:'SYLLBOT',papers:'Papers',pyq:'Previous Year Questions',notes:'Notes',mock:'Mock',kit:'Study Kit',plan:'Plan',doubt:'Doubt',drill:'ULTRA DRILL',sprint:'Exam Sprint',mistakes:'Mistake Notebook',offline:'Offline Pack',share:'Share Progress',profile:'Profile',about:'About Us',admin:'Admin',legal:'Legal'};
function skeletonHtml(rows){return '<div class="skel-wrap" aria-busy="true" aria-label="Loading">'+Array.from({length:rows||3},()=>'<div class="skel"></div>').join('')+'</div>'}
function emptyState(title,line,btnText,tab){return '<div class="empty-state"><h4>'+esc(title)+'</h4><p class="mut">'+esc(line)+'</p>'+(btnText?'<button class="btn" onclick="show(\''+tab+'\')">'+esc(btnText)+'</button>':'')+'</div>'}
function progressBar(pct,label){pct=Math.max(0,Math.min(100,Math.round(pct||0)));return '<div class="prog-row"><div class="bar" role="progressbar" aria-valuenow="'+pct+'" aria-valuemin="0" aria-valuemax="100" aria-label="'+esc(label||'Progress')+'"><div style="width:'+pct+'%"></div></div><b>'+pct+'%</b></div>'}
function trackerPct(){try{const d=trackerData();const all=d.flatMap(x=>x.units.flatMap(u=>u.topics));return all.length?Math.round(100*all.filter(t=>t.done).length/all.length):0}catch(e){return 0}}
function bestMockPct(){const m=(USER&&USER.mocks)||[];return m.length?Math.max(...m.map(x=>x.total?Math.round(100*x.score/x.total):0)):0}

/* ---------- Mistake Notebook ---------- */
function getMistakes(){return (state().mistakes||[]).slice()}
async function captureMistakes(list){
  if(!USER||!list||!list.length)return;
  const cur=getMistakes();
  const seen=new Set(cur.map(m=>m.q+'|'+m.subject));
  const fresh=list.filter(m=>m.q&&!seen.has(m.q+'|'+m.subject)).map(m=>({
    id:Date.now()+'-'+Math.random().toString(36).slice(2,7),
    q:String(m.q).slice(0,800),your:String(m.your||'Not attempted').slice(0,400),
    correct:String(m.correct||'').slice(0,400),explanation:String(m.explanation||'').slice(0,1800),
    subject:String(m.subject||'General').slice(0,120),topic:String(m.topic||'').slice(0,160),
    source:m.source||'mock',mastered:false,at:Date.now()}));
  if(fresh.length)await saveState('mistakes',[...fresh,...cur].slice(0,200));
  return fresh.length;
}
let mistakeFilter='all',reviseIdx=null,reviseShow=false;
function vMistakes(el){
  if(needLogin(el))return;
  const all=getMistakes();
  const subs=['all',...new Set(all.map(m=>m.subject))];
  const list=all.filter(m=>mistakeFilter==='all'||m.subject===mistakeFilter);
  const due=all.filter(m=>!m.mastered).length;
  el.innerHTML='<h2>Mistake Notebook</h2>'
  +'<div class="card"><h3>Wrong answers, saved automatically</h3><ul class="pts">'
  +'<li>Wrong mock and Drill answers land here with the correct answer and detailed explanation.</li>'
  +'<li><b>'+due+'</b> mistake'+(due===1?'':'s')+' due for revision • <b>'+all.filter(m=>m.mastered).length+'</b> mastered.</li></ul>'
  +(due?'<button class="btn magnetic" onclick="startRevise()">Revise mistakes</button> ':'')
  +'<label>Filter by subject</label><select onchange="mistakeFilter=this.value;reviseIdx=null;vMistakes(document.getElementById(\'main\'));enhance(document.getElementById(\'main\'))">'
  +subs.map(s=>'<option value="'+esc(s)+'"'+(mistakeFilter===s?' selected':'')+'>'+(s==='all'?'All subjects':esc(s))+'</option>').join('')+'</select>'
  +'<div id="reviseBox">'+(reviseIdx!=null?reviseHtml(list):'')+'</div></div>'
  +(list.length?list.map(m=>'<div class="card mistake-card"><p><span class="tag">'+esc(m.subject)+'</span>'
    +(m.topic?'<span class="tag light">'+esc(m.topic)+'</span>':'')
    +'<span class="tag light">'+esc(m.source)+'</span>'
    +(m.mastered?'<span class="tag">Mastered</span>':'<span class="tag warn">Due</span>')
    +'<span class="mut small-t"> '+new Date(m.at).toLocaleDateString()+'</span></p>'
    +'<h4 style="color:var(--ink)">'+esc(m.q)+'</h4>'
    +'<ul class="pts"><li><b>Your answer:</b> '+esc(m.your)+'</li><li><b>Correct answer:</b> '+esc(m.correct)+'</li></ul>'
    +'<div class="ans"><b>Detailed explanation</b>'+mdPoints(m.explanation||'Correct answer: '+m.correct)+'</div>'
    +'<div class="row" style="margin-top:10px"><button class="btn small" onclick="toggleMastered(\''+m.id+'\')">'+(m.mastered?'Mark due again':'Mark mastered')+'</button>'
    +'<button class="btn small ghost" onclick="deleteMistake(\''+m.id+'\')">Delete</button></div></div>').join('')
    :'<div class="card">'+emptyState('No mistakes here yet','Finish a mock or Drill round — wrong answers are saved here automatically for revision.','Take a mock','mock')+'</div>');
}
function reviseHtml(list){
  const due=list.filter(m=>!m.mastered);
  if(!due.length)return emptyState('All caught up','No due mistakes in this filter. Nice work.','Back to Dashboard','dash');
  const i=Math.min(reviseIdx,due.length-1),m=due[i];
  return '<div class="out revise-card"><p><span class="tag">Revise '+(i+1)+' / '+due.length+'</span> <span class="tag light">'+esc(m.subject)+'</span></p>'
  +'<h4 style="color:var(--ink)">'+esc(m.q)+'</h4>'
  +(reviseShow?'<ul class="pts"><li><b>Correct answer:</b> '+esc(m.correct)+'</li><li><b>You had answered:</b> '+esc(m.your)+'</li></ul>'
    +'<div class="ans"><b>Detailed explanation</b>'+mdPoints(m.explanation||'Correct answer: '+m.correct)+'</div>'
    +'<div class="row" style="margin-top:10px"><button class="btn" onclick="reviseMastered(\''+m.id+'\')">I know this now</button>'
    +'<button class="btn ghost" onclick="reviseNext()">Still learning — next</button></div>'
    :'<button class="btn" onclick="reviseShow=true;vMistakes(document.getElementById(\'main\'));enhance(document.getElementById(\'main\'))">Show answer</button>')
  +'</div>';
}
function startRevise(){reviseIdx=0;reviseShow=false;vMistakes($('main'));enhance($('main'));const b=$('reviseBox');b&&b.scrollIntoView&&b.scrollIntoView({block:'nearest'})}
function reviseNext(){reviseIdx=(reviseIdx||0)+1;reviseShow=false;vMistakes($('main'));enhance($('main'))}
async function reviseMastered(id){await toggleMastered(id,true);reviseShow=false;vMistakes($('main'));enhance($('main'))}
async function toggleMastered(id,silent){
  const all=getMistakes().map(m=>m.id===id?{...m,mastered:!m.mastered}:m);
  await saveState('mistakes',all);
  if(!silent){toast('Mistake updated.');vMistakes($('main'));enhance($('main'))}
}
async function deleteMistake(id){
  await saveState('mistakes',getMistakes().filter(m=>m.id!==id));
  toast('Mistake deleted.');vMistakes($('main'));enhance($('main'));
}

/* ---------- Exam Sprint ---------- */
function getSprint(){return state().examSprint||null}
function sprintProgress(sp){
  if(!sp||!sp.days)return 0;
  const all=sp.days.flatMap(d=>d.tasks);
  return all.length?Math.round(100*all.filter(t=>t.done).length/all.length):0;
}
function buildSprintDays(subs,examDate,hours){
  const today=new Date();today.setHours(0,0,0,0);
  const exam=new Date(examDate+'T00:00:00');
  let nDays=Math.max(1,Math.min(60,Math.round((exam-today)/86400000)));
  const tracker=trackerData();
  const units=[];
  subs.forEach(s=>{
    const t=tracker.find(x=>x.subject===s);
    const us=t?t.units:[1,2,3,4,5].map(n=>({name:'Unit '+n,topics:[]}));
    us.forEach(u=>{
      const topics=(u.topics||[]).filter(x=>!/add your topics/i.test(x.t)).map(x=>x.t);
      units.push({subject:s,unit:u.name,topics});
    });
  });
  const weak=(profile().weak||[]).concat(weakTopics().map(([t])=>t));
  const days=[];
  for(let d=0;d<nDays;d++){
    const date=new Date(today);date.setDate(date.getDate()+d);
    const tasks=[];
    const perDay=Math.max(1,Math.ceil(units.length/Math.max(1,nDays-1)));
    for(let k=0;k<perDay;k++){
      const u=units[d*perDay+k];
      if(u)tasks.push({t:'Revise '+u.subject+' — '+u.unit+(u.topics.length?': '+u.topics.slice(0,4).join(', '):''),kind:'revise',done:false});
    }
    if(!tasks.length)tasks.push({t:'Full revision: '+subs.join(', ')+' — weak topics first'+(weak.length?' ('+weak.slice(0,3).join(', ')+')':''),kind:'revise',done:false});
    tasks.push({t:'PYQ repeats: solve previous-year questions for today\'s units, detailed answers',kind:'pyq',done:false});
    tasks.push({t:'Formula revision sheet for today\'s subjects (θ π Δ √ ∫ signs)',kind:'formula',done:false});
    tasks.push({t:'ULTRA DRILL rapid round (hold 10 seconds)',kind:'drill',done:false});
    if(d%3===2||d===nDays-1)tasks.push({t:(d===nDays-1?'Final full mock — exam timing, then Mistake Notebook revision':'Timed mock section + review wrong answers in Mistake Notebook'),kind:'mock',done:false});
    days.push({date:date.toISOString().slice(0,10),hours,tasks});
  }
  return days;
}
function vSprint(el){
  if(needLogin(el))return;
  if(noSubjects(el))return;
  const sp=getSprint();
  const today=todayKey();
  let h='<h2>Exam Sprint</h2><div class="card"><h3>Your day-by-day revision sprint</h3><ul class="pts">'
  +'<li>Pick subject(s), exam date and hours per day — plan covers syllabus units, PYQ repeats, formulas, Drill and mocks.</li>'
  +'<li>Tick tasks as you finish. Missed a day? Remaining tasks reschedule automatically.</li></ul>'
  +'<label>Subjects (select all that apply)</label><div class="checks" id="sprintSubs">'
  +subjects().map(s=>'<label><input type="checkbox" value="'+esc(s)+'"'+(sp&&sp.subjects.includes(s)?' checked':'')+'> '+esc(s)+'</label>').join('')
  +'<label><input type="checkbox" onchange="selectAllChecks(\'sprintSubs\',this)"> Select all</label></div>'
  +'<div class="row"><div><label>Exam date</label><input type="date" id="sprintDate" value="'+esc(sp?sp.examDate:'')+'"></div>'
  +'<div><label>Hours per day</label><select id="sprintHours">'+[1,2,3,4,5,6,8].map(x=>'<option'+((sp?sp.hours:3)===x?' selected':'')+'>'+x+'</option>').join('')+'</select></div></div>'
  +'<button class="btn magnetic" onclick="createSprint()">'+(sp?'Rebuild sprint plan':'Create sprint plan')+'</button>'
  +(sp?' <button class="btn ghost" onclick="rescheduleSprint(true)">Reschedule missed tasks</button>':'')
  +'<p class="msg" id="sprintMsg"></p></div>';
  if(sp){
    const pct=sprintProgress(sp);
    h+='<div class="card"><h3>Sprint progress — '+esc(sp.subjects.join(', '))+'</h3>'
    +progressBar(pct,'Exam Sprint progress')
    +'<p class="mut small-t">Exam date: '+esc(sp.examDate)+' • '+sp.hours+' hours/day • Tick tasks below; progress is saved.</p></div>'
    +sp.days.map((d,di)=>{
      const done=d.tasks.filter(t=>t.done).length;
      const isToday=d.date===today,isPast=d.date<today;
      return '<div class="card sprint-day'+(isToday?' sprint-today':'')+'"><h3>'+(isToday?'Today — ':'')+esc(d.date)+' <span class="tag light">'+done+'/'+d.tasks.length+' done</span>'
      +(isPast&&done<d.tasks.length?' <span class="tag warn">Missed tasks reschedule</span>':'')+'</h3>'
      +progressBar(d.tasks.length?100*done/d.tasks.length:0,'Day progress')
      +d.tasks.map((t,ti)=>'<label class="tick'+(t.done?' done':'')+'"><input type="checkbox" '+(t.done?'checked':'')
        +' onchange="tickSprint('+di+','+ti+',this.checked)"><span>'+esc(t.t)+'</span></label>').join('')
      +'</div>';
    }).join('');
  }else{
    h+='<div class="card">'+emptyState('No sprint yet','Create one above and your daily revision plan appears here.','','')+'</div>';
  }
  el.innerHTML=h;
  if(sp)autoRescheduleSprint(sp);
}
async function createSprint(){
  const subs=[...document.querySelectorAll('#sprintSubs input[type=checkbox]:checked')].map(x=>x.value).filter(v=>v&&v!=='on');
  const date=$('sprintDate').value,hours=+$('sprintHours').value,msg=$('sprintMsg');
  if(!subs.length){msg.className='msg err';msg.textContent='Pick at least one subject.';return}
  if(!date||date<todayKey()){msg.className='msg err';msg.textContent='Pick an exam date from today onwards.';return}
  const sp={subjects:subs,examDate:date,hours,days:buildSprintDays(subs,date,hours),createdAt:Date.now()};
  await saveState('examSprint',sp);await markActive();
  toast('Exam Sprint plan created.');vSprint($('main'));enhance($('main'));
}
async function tickSprint(di,ti,done){
  const sp=getSprint();if(!sp)return;
  sp.days[di].tasks[ti].done=done;
  await saveState('examSprint',sp);
  if(done)await markActive();
  vSprint($('main'));enhance($('main'));
}
async function autoRescheduleSprint(sp){
  const today=todayKey();
  const missed=[];
  let changed=false;
  sp.days.forEach(d=>{
    if(d.date<today){
      d.tasks=d.tasks.filter(t=>{if(!t.done){missed.push(t);changed=true;return false}return true});
    }
  });
  if(!changed||!missed.length)return;
  const future=sp.days.filter(d=>d.date>=today);
  if(!future.length)return;
  missed.forEach((t,i)=>future[i%future.length].tasks.unshift({...t,t:'Rescheduled: '+t.t.replace(/^Rescheduled: /,'')}));
  await saveState('examSprint',sp);
  toast(missed.length+' missed sprint task(s) rescheduled.');
  if(TAB==='sprint'){vSprint($('main'));enhance($('main'))}
}
async function rescheduleSprint(manual){
  const sp=getSprint();if(!sp)return;
  await autoRescheduleSprint(sp);
  if(manual)toast('Sprint checked — missed tasks moved to upcoming days.');
}

/* ---------- SYLLBOT photo doubt ---------- */
let botImage=null;
async function botImgPicked(input){
  const f=input.files&&input.files[0];if(!f)return;
  if(!/^image\//.test(f.type)){toast('That is not an image. Pick a JPG or PNG photo of the question.');input.value='';return}
  if(f.size>3.5*1024*1024){toast('Photo over 3.5 MB — use a smaller photo.');input.value='';return}
  try{
    botImage={imageBase64:await fileB64(f),imageMime:f.type||'image/jpeg'};
    const prev=$('botImgPrev');
    if(prev)prev.innerHTML='<div class="bot-img-prev"><img alt="Question photo attached" src="data:'+botImage.imageMime+';base64,'+botImage.imageBase64+'">'
      +'<span>Photo attached — tap Send for a step-by-step answer.</span>'
      +'<button type="button" class="btn ghost small" onclick="clearBotImage()">Remove photo</button></div>';
  }catch(e){toast('Could not read that photo. Try another image.')}
}
function clearBotImage(){botImage=null;const p=$('botImgPrev');if(p)p.innerHTML='';const i=$('botImg');if(i)i.value=''}
async function saveBotNote(i){
  const m=(USER.syllbot||[])[i];if(!m)return;
  try{
    await api('add-note',{subject:'SYLLBOT',title:String(m.q||'SYLLBOT answer').slice(0,80),body:'Q: '+(m.q||'')+'\n\n'+(m.a||'')});
    toast('Saved to your notes.');
  }catch(e){toast(e.message)}
}

/* ---------- Offline Pack ---------- */
function vOffline(el){
  if(needLogin(el))return;
  if(noSubjects(el))return;
  el.innerHTML='<h2>Offline Pack</h2><div class="card"><h3>Download one subject, study anywhere</h3><ul class="pts">'
  +'<li>One self-contained HTML file: syllabus units, weak topics, your saved notes for the subject, mistakes to revise, plus AI formula sheet and PYQ expected topics (labeled generated).</li>'
  +'<li>Works offline after download — open it in any browser, no internet needed.</li>'
  +'<li>The pack is also cached in the app where your browser supports it.</li></ul>'
  +'<label>Subject</label><select id="offSub">'+subjectOptions()+'</select>'
  +'<button class="btn magnetic" onclick="downloadOfflinePack()">Download offline pack</button>'
  +'<div id="offOut"></div></div>'
  +'<div class="card"><h3>Share your progress</h3><p class="mut">Streak, syllabus %, best mock — one image card for WhatsApp / Instagram.</p>'
  +'<button class="btn" onclick="show(\'share\')">Create progress card</button></div>';
}
async function downloadOfflinePack(){
  const subject=$('offSub').value,out=$('offOut');
  out.innerHTML=skeletonHtml(3)+'<p class="mut">Building your offline pack — formula sheet and PYQ topics are generated for your syllabus…</p>';
  const tracker=trackerData().find(x=>x.subject===subject);
  const notes=(USER.notes||[]).filter(n=>(n.subject||'').toLowerCase()===subject.toLowerCase()||subject.toLowerCase().includes((n.subject||'').toLowerCase()));
  const mistakes=getMistakes().filter(m=>m.subject===subject&&!m.mastered);
  const weak=weakTopics().map(([t])=>t).concat(profile().weak||[]);
  let formula='',pyq='',aiNote='';
  try{
    const [f,p]=await Promise.allSettled([
      ai('formula',{subject,context:ctx()}),
      ai('pyq-intel',{subject,context:ctx()})]);
    if(f.status==='fulfilled')formula=f.value.text||'';
    if(p.status==='fulfilled')pyq=p.value.text||'';
    if(!formula&&!pyq)aiNote='AI sections could not be generated right now — pack still contains your syllabus, notes, weak topics and mistakes.';
  }catch(e){aiNote='AI sections could not be generated right now — pack still contains your syllabus, notes, weak topics and mistakes.'}
  const unitsHtml=tracker?tracker.units.map(u=>'<h3>'+esc(u.name)+'</h3><ul>'
    +u.topics.map(t=>'<li>'+(t.done?'✓ ':'○ ')+esc(t.t)+'</li>').join('')+'</ul>').join('')
    :'<p>No tracker units saved for this subject yet.</p>';
  const html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
  +'<title>'+esc(subject)+' — SYLLABIXAI Offline Pack</title><style>body{font-family:system-ui,sans-serif;background:#FFFFFF;color:#0A0A0A;max-width:820px;margin:auto;padding:22px;line-height:1.6}'
  +'h1,h2,h3{color:#0A0A0A}.card{background:#FAFAF7;border:1px solid #E4E4E7;border-radius:16px;padding:18px;margin:14px 0}li{margin:5px 0}.tag{background:#0A0A0A;color:#FFFFFF;border-radius:99px;padding:2px 10px;font-size:12px;font-weight:700}</style></head><body>'
  +'<h1>'+esc(subject)+'</h1><p><span class="tag">SYLLABIXAI Offline Pack</span> Generated '+new Date().toLocaleDateString()+' • syllabixai.vercel.app</p>'
  +(aiNote?'<div class="card"><b>Note:</b> '+esc(aiNote)+'</div>':'')
  +'<div class="card"><h2>Syllabus units</h2>'+unitsHtml+'</div>'
  +'<div class="card"><h2>Weak topics to revise first</h2>'+(weak.length?'<ul>'+weak.map(w=>'<li>'+esc(w)+'</li>').join('')+'</ul>':'<p>No weak topics recorded yet.</p>')+'</div>'
  +'<div class="card"><h2>Formula sheet <span class="tag">AI-generated — verify with textbook</span></h2>'+(formula?mdPoints(formula):'<p>Not generated this time. Re-download when online.</p>')+'</div>'
  +'<div class="card"><h2>PYQ repeats &amp; expected topics <span class="tag">AI analysis — prediction, not official</span></h2>'+(pyq?mdPoints(pyq):'<p>Not generated this time. Re-download when online.</p>')+'</div>'
  +'<div class="card"><h2>Your saved notes</h2>'+(notes.length?notes.map(n=>'<h3>'+esc(n.title||n.subject||'Note')+'</h3><div style="white-space:pre-wrap">'+esc(n.body||'')+'</div>').join(''):'<p>No saved text notes for this subject yet.</p>')+'</div>'
  +'<div class="card"><h2>Mistakes to revise</h2>'+(mistakes.length?mistakes.map(m=>'<h3>'+esc(m.q)+'</h3><ul><li><b>Correct:</b> '+esc(m.correct)+'</li></ul>'+mdPoints(m.explanation||'')).join(''):'<p>No due mistakes for this subject.</p>')+'</div>'
  +'<p>One syllabus. One plan. No last-night panic. — SYLLABIXAI</p></body></html>';
  const blob=new Blob([html],{type:'text/html'});
  const name=subject.replace(/[^a-z0-9]+/gi,'-').replace(/^-|-$/g,'')+'-offline-pack.html';
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),4000);
  let cached=false;
  try{
    if('caches' in window){
      const c=await caches.open('syllabixai-offline-packs');
      await c.put('/offline-pack/'+encodeURIComponent(subject),new Response(blob,{headers:{'content-type':'text/html'}}));
      cached=true;
    }
  }catch(e){}
  out.innerHTML='<div class="out"><h4>Offline pack downloaded</h4><ul class="pts"><li><b>'+esc(name)+'</b> — open it anytime, no internet needed.</li>'
  +'<li>'+(cached?'Also cached in this browser for offline use.':'Browser cache not available here — the downloaded file is your offline copy.')+'</li></ul></div>';
  markActive();
}

/* ---------- Share Progress Card ---------- */
function vShare(el){
  if(needLogin(el))return;
  const sk=streakInfo();
  el.innerHTML='<h2>Share Progress</h2><div class="card"><h3>Your progress card</h3><ul class="pts">'
  +'<li>Streak: <b>'+sk.streak+' day'+(sk.streak===1?'':'s')+'</b> • Syllabus: <b>'+trackerPct()+'%</b> • Best mock: <b>'+bestMockPct()+'%</b></li>'
  +'<li>Your email is never on the card. Name appears only if you switch it on.</li></ul>'
  +'<label class="tick"><input type="checkbox" id="shareName" onchange="drawProgressCard()"><span>Show my name on the card</span></label>'
  +'<canvas id="shareCanvas" width="1080" height="1080" style="width:100%;max-width:420px;border-radius:20px;border:1.5px solid var(--line)" role="img" aria-label="SYLLABIXAI progress card preview"></canvas>'
  +'<div class="row" style="margin-top:14px"><button class="btn magnetic" onclick="downloadProgressCard()">Download PNG</button>'
  +'<button class="btn" onclick="shareProgressCard()">Share</button>'
  +'<a class="btn ghost" style="text-decoration:none" target="_blank" rel="noopener" href="https://wa.me/?text='+encodeURIComponent('My SYLLABIXAI study streak is on. One syllabus. One plan. No last-night panic: https://syllabixai.vercel.app/')+'">WhatsApp</a></div>'
  +'<p class="mut small-t">WhatsApp opens with text + link — attach the downloaded PNG in the chat. Share button sends the image directly where supported.</p></div>';
  drawProgressCard();
}
function drawProgressCard(){
  const c=$('shareCanvas');if(!c)return;
  const x=c.getContext&&c.getContext('2d');if(!x){toast('Progress card is not supported on this browser.');return}const sk=streakInfo();
  x.fillStyle='#0A0A0A';x.fillRect(0,0,1080,1080);
  x.fillStyle='#FFFFFF';x.beginPath();x.arc(920,150,190,0,7);x.fill();
  x.fillStyle='#0A0A0A';x.beginPath();x.arc(920,150,120,0,7);x.fill();
  x.fillStyle='#FFFFFF';x.font='900 74px system-ui,sans-serif';x.fillText('SYLLABIXAI',80,150);
  x.font='700 38px system-ui,sans-serif';x.fillText('One syllabus. One plan.',80,215);
  x.fillText('No last-night panic.',80,268);
  const showName=$('shareName')&&$('shareName').checked&&profile().name;
  if(showName){x.font='800 44px system-ui,sans-serif';x.fillText(profile().name,80,350)}
  const stats=[[sk.streak+' day'+(sk.streak===1?'':'s'),'study streak'],[trackerPct()+'%','syllabus done'],[bestMockPct()+'%','best mock score']];
  stats.forEach(([v,l],i)=>{
    const y=440+i*165;
    x.fillStyle='rgba(255,255,255,.14)';x.beginPath();if(x.roundRect)x.roundRect(80,y-78,920,138,28);else x.rect(80,y-78,920,138);x.fill();
    x.fillStyle='#FFFFFF';x.font='900 72px system-ui,sans-serif';x.fillText(v,120,y+18);
    x.font='700 36px system-ui,sans-serif';x.fillText(l,560,y+12);
  });
  x.font='800 40px system-ui,sans-serif';x.fillText('syllabixai.vercel.app',80,1000);
}
function progressCardBlob(){return new Promise(r=>$('shareCanvas').toBlob(r,'image/png'))}
async function downloadProgressCard(){
  const b=await progressCardBlob();if(!b){toast('Card could not be created. Try again.');return}
  const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='syllabixai-progress.png';a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast('Progress card downloaded.');
}
async function shareProgressCard(){
  const b=await progressCardBlob();
  const file=b?new File([b],'syllabixai-progress.png',{type:'image/png'}):null;
  try{
    if(file&&navigator.canShare&&navigator.canShare({files:[file]})){
      await navigator.share({files:[file],title:'My SYLLABIXAI progress',text:'One syllabus. One plan. No last-night panic: https://syllabixai.vercel.app/'});
      return;
    }
    if(navigator.share){await navigator.share({title:'SYLLABIXAI',text:'One syllabus. One plan. No last-night panic.',url:'https://syllabixai.vercel.app/'});return}
    throw new Error('no-share');
  }catch(e){if(e&&e.name==='AbortError')return;toast('Direct share not supported here — download the PNG and share it.')}
}

/* ---------- Dashboard priority strip ---------- */
function dashboardPriorityHtml(){
  const sp=getSprint(),due=getMistakes().filter(m=>!m.mastered).length;
  const todayTasks=sp?(sp.days.find(d=>d.date===todayKey())||{tasks:[]}).tasks:[];
  const todayDone=todayTasks.filter(t=>t.done).length;
  return '<div class="priority-grid">'
  +'<div class="card priority-card"><h3>Exam Sprint</h3>'
  +(sp?progressBar(sprintProgress(sp),'Exam Sprint progress')
      +'<p class="mut small-t">Today: '+todayDone+'/'+todayTasks.length+' sprint tasks done.</p>'
      +'<button class="btn" onclick="show(\'sprint\')">Open today\'s sprint</button>'
    :'<p class="mut">Day-by-day revision plan till your exam.</p><button class="btn" onclick="show(\'sprint\')">Create sprint</button>')
  +'</div>'
  +'<div class="card priority-card"><h3>Mistakes due</h3><div class="big">'+due+'</div>'
  +'<p class="mut small-t">'+(due?'Wrong mock/Drill answers waiting for revision.':'No due mistakes. Keep it clean.')+'</p>'
  +'<button class="btn '+(due?'':'ghost')+'" onclick="show(\'mistakes\')">'+(due?'Revise mistakes':'Open notebook')+'</button></div>'
  +'<div class="card priority-card"><h3>Syllabus progress</h3>'+progressBar(trackerPct(),'Syllabus progress')
  +'<p class="mut small-t">Best mock '+bestMockPct()+'% • Offline pack + progress card ready.</p>'
  +'<div class="row"><button class="btn" onclick="show(\'offline\')">Offline pack</button>'
  +'<button class="btn ghost small" onclick="show(\'share\')">Share card</button></div></div>'
  +'</div>';
}

/* ---------- Global search + recent ---------- */
const SEARCH_PAGES=Object.entries(PAGE_LABELS).map(([id,t])=>({id,title:t,kind:'Page'}));
function recentSearches(){try{return JSON.parse(localStorage.getItem('syllabixai-recent-search')||'[]')}catch(e){return[]}}
function saveRecentSearch(q){
  q=q.trim();if(!q)return;
  const list=[q,...recentSearches().filter(x=>x.toLowerCase()!==q.toLowerCase())].slice(0,6);
  try{localStorage.setItem('syllabixai-recent-search',JSON.stringify(list))}catch(e){}
}
function globalSearchItems(q){
  q=q.toLowerCase();
  const pages=SEARCH_PAGES.filter(p=>p.title.toLowerCase().includes(q));
  const subs=(USER?subjects():[]).filter(s=>s.toLowerCase().includes(q))
    .map(s=>({id:'papers',title:s,kind:'Subject — papers & PYQ'}));
  const tools=[['syllbot','Ask SYLLBOT a question'],['drill','ULTRA DRILL rapid revision'],['mock','Timed mock test'],['notes','Notes AI + flashcards'],['kit','Formula sheets + Study Kit'],['sprint','Exam Sprint plan'],['mistakes','Mistake Notebook revision'],['offline','Download offline pack'],['share','Share progress card']]
    .filter(([,t])=>t.toLowerCase().includes(q)).map(([id,t])=>({id,title:t,kind:'Tool'}));
  const seen=new Set();
  return [...pages,...tools,...subs].filter(x=>{const k=x.id+x.title;if(seen.has(k))return false;seen.add(k);return true}).slice(0,10);
}
function renderGlobalSearch(){
  const input=$('globalSearch'),box=$('globalSearchResults');
  if(!input||!box)return;
  const q=input.value.trim();
  if(!q){
    const rec=recentSearches();
    box.innerHTML=rec.length?'<div class="gs-head">Recent searches</div>'+rec.map(r=>'<button type="button" class="gs-item" onclick="useRecentSearch(\''+esc(r).replace(/'/g,"\\'")+'\')">'+esc(r)+'</button>').join(''):'';
    box.classList.toggle('on',!!rec.length);
    return;
  }
  const items=globalSearchItems(q);
  box.innerHTML=items.length?items.map(x=>'<button type="button" class="gs-item" onclick="goGlobalSearch(\''+x.id+'\',\''+esc(q).replace(/'/g,"\\'")+'\')"><b>'+esc(x.title)+'</b><small>'+esc(x.kind)+'</small></button>').join('')
    :'<div class="gs-empty">No match. Try: papers, mock, drill, formulas, sprint.</div>';
  box.classList.add('on');
}
function useRecentSearch(q){const i=$('globalSearch');if(i){i.value=q;renderGlobalSearch();i.focus()}}
function goGlobalSearch(id,q){
  saveRecentSearch(q);
  const box=$('globalSearchResults');if(box)box.classList.remove('on');
  show(id);
}
function initGlobalSearch(){
  const input=$('globalSearch');if(!input||input._bound)return;input._bound=true;
  input.addEventListener('input',renderGlobalSearch);
  input.addEventListener('focus',renderGlobalSearch);
  input.addEventListener('keydown',e=>{
    if(e.key==='Escape'){$('globalSearchResults').classList.remove('on');input.blur()}
    if(e.key==='Enter'){
      const first=document.querySelector('#globalSearchResults .gs-item');
      if(first)first.click();
    }
  });
  document.addEventListener('click',e=>{
    if(!e.target.closest||!e.target.closest('.global-search'))$('globalSearchResults').classList.remove('on');
  });
}

/* ---------- Breadcrumb / back clarity + lazy images ---------- */
const _showOrig=show;
show=function(id,arg){
  _showOrig(id,arg);
  initGlobalSearch();
  document.querySelectorAll('#main img').forEach(img=>{img.loading='lazy';img.decoding='async'});
  if(id!=='home'&&id!=='dash'){
    const main=$('main');
    if(main&&!main.querySelector('.crumb')){
      const crumb=document.createElement('div');
      crumb.className='crumb';
      crumb.innerHTML='<button type="button" class="btn ghost small" onclick="show(\'dash\')" aria-label="Back to Dashboard">← Dashboard</button>'
        +'<span aria-current="page">'+esc(PAGE_LABELS[id]||id)+'</span>';
      main.prepend(crumb);
    }
  }
};
document.addEventListener('DOMContentLoaded',initGlobalSearch);
initGlobalSearch();
