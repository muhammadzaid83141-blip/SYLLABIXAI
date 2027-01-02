'use strict';
/* ===== SYLLABIXAI feature pack 2026-12-31 =====
   Daily Challenge, Focus Timer, Formula of the Day, Revision Checklist,
   Streak Calendar, Exam Readiness, Quick Notes, Friend Challenge,
   Share Invite. All data is the student's own (state via save-state);
   nothing fake: readiness shows its formula, challenge score is real. */
(function(){
const SITE='https://syllabixai.vercel.app/';
const SHARE_MSG='SYLLABIXAI — one syllabus, one plan, no last-night panic. Free study app for Class 10/12, JEE, NEET, KCET & VTU: SYLLBOT, papers with answers, PYQ, notes AI, mocks & ULTRA DRILL.';
function refParam(){try{return (USER&&USER.refCode)?('?ref='+encodeURIComponent(USER.refCode)):''}catch(e){return''}}
function shareUrl(){return SITE+refParam()}
function shareText(extra){return (extra?extra+' ':'')+SHARE_MSG+' '+shareUrl()}
window.sxShare=function(kind,extra){
  const text=shareText(extra),url=shareUrl();
  if(kind==='whatsapp')window.open('https://wa.me/?text='+encodeURIComponent(text),'_blank','noopener');
  else if(kind==='telegram')window.open('https://t.me/share/url?url='+encodeURIComponent(url)+'&text='+encodeURIComponent(text),'_blank','noopener');
  else if(kind==='x')window.open('https://twitter.com/intent/tweet?text='+encodeURIComponent(text),'_blank','noopener');
  else if(kind==='linkedin')window.open('https://www.linkedin.com/sharing/share-offsite/?url='+encodeURIComponent(url),'_blank','noopener');
  else if(kind==='copy'){
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(text).then(()=>toast('Invite link copied. Send it to your friends.')).catch(()=>toast(url));
    else toast(url);
  }else if(navigator.share){navigator.share({title:'SYLLABIXAI',text,url}).catch(()=>{})}
  else window.sxShare('copy',extra);
};
function shareButtonsHtml(extra){
  const x=extra?("'"+String(extra).replace(/'/g,"\\'")+"'"):'null';
  return '<div class="row sx-share-row">'
  +'<button class="btn magnetic" onclick="sxShare(\'whatsapp\','+x+')">WhatsApp</button>'
  +'<button class="btn ghost" onclick="sxShare(\'telegram\','+x+')">Telegram</button>'
  +'<button class="btn ghost" onclick="sxShare(\'x\','+x+')">X</button>'
  +'<button class="btn ghost" onclick="sxShare(\'linkedin\','+x+')">LinkedIn</button>'
  +'<button class="btn ghost" onclick="sxShare(\'copy\','+x+')">Copy invite link</button>'
  +(navigator.share?'<button class="btn ghost" onclick="sxShare(\'native\','+x+')">More apps</button>':'')
  +'</div>';
}

/* ---------- Formula of the Day (curated bank, rotates daily) ---------- */
const FORMULAS=[
['Mathematics','Quadratic formula','x = (−b ± √(b² − 4ac)) / 2a','Roots of ax² + bx + c = 0. Discriminant Δ = b² − 4ac decides real / equal / complex roots.'],
['Mathematics','sin²θ + cos²θ','sin²θ + cos²θ = 1','Base trig identity. Divide by cos²θ to get 1 + tan²θ = sec²θ.'],
['Mathematics','Derivative of xⁿ','d/dx (xⁿ) = n·xⁿ⁻¹','Power rule. Chain rule: multiply by derivative of the inside function.'],
['Mathematics','AP nth term & sum','aₙ = a + (n−1)d ;  Sₙ = n/2 · [2a + (n−1)d]','a = first term, d = common difference, n = number of terms.'],
['Mathematics','Distance formula','d = √[(x₂−x₁)² + (y₂−y₁)²]','Pythagoras in coordinate geometry. Midpoint = ((x₁+x₂)/2, (y₁+y₂)/2).'],
['Physics','Newton second law','F = m·a','Force = mass × acceleration. 1 N = 1 kg·m/s². Momentum p = m·v.'],
['Physics','Ohm law & power','V = I·R ;  P = V·I = I²R','V voltage, I current, R resistance. Series R adds; parallel 1/R adds.'],
['Physics','Kinematics','v = u + a·t ;  s = u·t + ½a·t² ;  v² = u² + 2a·s','u initial velocity, v final, a acceleration, s displacement, t time.'],
['Physics','Lens / mirror formula','1/f = 1/v + 1/u ;  m = v/u','Sign convention matters — draw the ray diagram first, then substitute.'],
['Physics','Energy','KE = ½m·v² ;  PE = m·g·h','Mechanical energy KE + PE stays constant when only gravity does work.'],
['Chemistry','Mole concept','n = mass / molar mass ;  1 mol = 6.022 × 10²³ particles','Avogadro number Nₐ = 6.022 × 10²³ mol⁻¹. Molarity = moles / litre.'],
['Chemistry','pH','pH = −log₁₀[H⁺]','pH < 7 acidic, = 7 neutral, > 7 basic. pH + pOH = 14 at 25 °C.'],
['Chemistry','Ideal gas','P·V = n·R·T','R = 0.0821 L·atm·mol⁻¹·K⁻¹. Always convert T to kelvin.'],
['Biology','Photosynthesis','6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂','Light reactions make ATP + NADPH; Calvin cycle fixes CO₂ into sugar.'],
['Computer Science','Binary search','Comparisons ≈ log₂(n)','Sorted array only. Each step halves the search space.'],
['Computer Science','Big-O basics','O(1) < O(log n) < O(n) < O(n log n) < O(n²)','Nested loops usually mean O(n²). Sorting best case is O(n log n) comparison-based.'],
['Mathematics','Area & volume','Circle A = πr² ;  Sphere V = 4⁄3πr³ ;  Cylinder V = πr²h','π ≈ 3.14159. Surface area sphere = 4πr².'],
['Physics','Wave relation','v = f·λ','v wave speed, f frequency (Hz), λ wavelength. Period T = 1/f.'],
['Mathematics','Probability','P(E) = favourable outcomes / total outcomes','0 ≤ P(E) ≤ 1. P(not E) = 1 − P(E).'],
['Chemistry','Percentage composition','% element = (mass of element / molar mass) × 100','Use atomic masses from the periodic table; check total ≈ 100%.'],
['Mathematics','Log rules','log(a·b) = log a + log b ;  log(aⁿ) = n·log a','logₐ(a) = 1, log(1) = 0. Change of base: log_b a = ln a / ln b.'],
['Physics','Gravitation','F = G·m₁·m₂ / r²','G = 6.674 × 10⁻¹¹ N·m²/kg². g = G·M/R² on a planet surface.'],
];
function formulaOfDay(){
  const now=new Date();const start=new Date(now.getFullYear(),0,0);
  const day=Math.floor((now-start)/864e5);
  return FORMULAS[day%FORMULAS.length];
}
function formulaHtml(){
  const f=formulaOfDay();
  return '<div class="card sx-formula"><p class="sx-eyebrow">Formula of the day • '+esc(f[0])+'</p>'
  +'<h3>'+esc(f[1])+'</h3><div class="sx-formula-big">'+esc(f[2])+'</div>'
  +'<p class="mut">'+esc(f[3])+'</p>'
  +'<div class="row"><button class="btn small ghost" onclick="show(\'syllbot\')">Ask SYLLBOT to explain</button>'
  +'<button class="btn small ghost" onclick="sxSaveFormula()">Save to notes</button></div></div>';
}
window.sxSaveFormula=async function(){
  if(!USER){toast('Login first to save notes.');show('home');return}
  const f=formulaOfDay();
  try{await api('add-note',{subject:'Formula of the Day',title:f[1],body:f[1]+'\n'+f[2]+'\n'+f[3]});toast('Saved to your notes.')}
  catch(e){toast(e.message)}
};

/* ---------- Exam readiness (transparent formula, own data only) ---------- */
function readiness(){
  const st=state();const parts=[];
  const plan=st['plan-'+todayKey()]||[];
  const planPct=plan.length?Math.round(100*plan.filter(i=>i.done).length/plan.length):0;
  parts.push(['Today plan',planPct,20]);
  const mocks=(USER&&USER.mocks)||[];
  const mockPct=mocks.length?Math.round(mocks.reduce((a,m)=>a+(m.total?100*m.score/m.total:0),0)/mocks.length):0;
  parts.push(['Mock average ('+mocks.length+' mocks)',mockPct,30]);
  let trackPct=0;try{trackPct=trackerPct()}catch(e){}
  parts.push(['Syllabus tracker',trackPct,25]);
  const mis=st.mistakes||[];
  const misPct=mis.length?Math.round(100*mis.filter(m=>m.mastered).length/mis.length):0;
  parts.push(['Mistakes mastered ('+mis.filter(m=>m.mastered).length+'/'+mis.length+')',misPct,15]);
  const sk=(typeof streakInfo==='function')?streakInfo().streak:0;
  parts.push(['Streak ('+sk+' days, cap 7)',Math.min(100,Math.round(100*sk/7)),10]);
  const score=Math.round(parts.reduce((a,p)=>a+p[1]*p[2]/100,0));
  return {score,parts};
}
function readinessHtml(){
  const r=readiness();
  const label=r.score>=75?'Strong — keep revising':r.score>=50?'Getting ready':r.score>=25?'Building up':'Start today — small wins daily';
  return '<div class="card sx-ready"><p class="sx-eyebrow">Exam readiness • your data only</p>'
  +'<div class="sx-ready-row"><div class="big">'+r.score+'%</div><div><b>'+label+'</b>'
  +'<p class="mut small-t">Calculated from your plan, mocks, tracker, mistakes and streak — not a fake rank.</p></div></div>'
  +r.parts.map(p=>'<div class="prog-row"><span class="sx-part">'+esc(p[0])+'</span><div class="bar"><div style="width:'+p[1]+'%"></div></div><b>'+p[1]+'%</b></div>').join('')
  +'</div>';
}

/* ---------- Streak calendar (last 35 days) ---------- */
function streakCalHtml(){
  const st=state();const active=new Set(st.activeDays||[]);
  const daily=new Set(st.dailyDone||[]);
  let cells='';const d=new Date();
  const days=[];
  for(let i=34;i>=0;i--){const x=new Date(d);x.setDate(d.getDate()-i);days.push(x)}
  cells=days.map(x=>{
    const k=x.toISOString().slice(0,10);
    const cls=daily.has(k)?'sx-day daily':(active.has(k)?'sx-day on':'sx-day');
    return '<span class="'+cls+'" title="'+k+(daily.has(k)?' • Daily Challenge done':active.has(k)?' • active':'' )+'">'+x.getDate()+'</span>';
  }).join('');
  const sk=(typeof streakInfo==='function')?streakInfo():{streak:0};
  return '<div class="card"><p class="sx-eyebrow">Streak calendar • last 35 days</p>'
  +'<h3>'+sk.streak+' day streak</h3><div class="sx-cal">'+cells+'</div>'
  +'<p class="mut small-t"><span class="sx-dot on"></span> active day &nbsp; <span class="sx-dot daily"></span> Daily Challenge done</p></div>';
}

/* ---------- Revision checklist (today, saved) ---------- */
function checklistItems(){
  const st=state();const key='checklist-'+todayKey();
  if(Array.isArray(st[key]))return st[key];
  const p=profile();const wt=(typeof weakTopics==='function')?weakTopics().map(x=>x[0]):[];
  const subs=subjects();
  const items=[];
  if(wt[0])items.push({t:'Revise weak topic: '+wt[0],done:false});
  else if(p.weak&&p.weak[0])items.push({t:'Revise weak subject: '+p.weak[0],done:false});
  if(subs[0])items.push({t:'Formula revision: '+subs[0],done:false});
  items.push({t:'Solve 10 PYQ / previous questions',done:false});
  items.push({t:'Daily Challenge — 5 questions',done:false});
  items.push({t:'25-minute Focus Timer session',done:false});
  items.push({t:'Revise Mistake Notebook',done:false});
  return items;
}
function checklistHtml(){
  const items=checklistItems();
  const done=items.filter(i=>i.done).length;
  return '<div class="card" id="sxChecklist"><p class="sx-eyebrow">Revision checklist • today</p>'
  +'<h3>'+done+' / '+items.length+' done</h3>'
  +'<div class="bar"><div style="width:'+(items.length?Math.round(100*done/items.length):0)+'%"></div></div>'
  +items.map((it,i)=>'<label class="tick'+(it.done?' done':'')+'"><input type="checkbox" '+(it.done?'checked':'')
    +' onchange="sxTickChecklist('+i+',this.checked)"><span>'+esc(it.t)+'</span></label>').join('')
  +'<div class="row"><input id="sxCheckAdd" placeholder="Add revision task" maxlength="120">'
  +'<button class="btn small" onclick="sxAddChecklist()">Add</button></div></div>';
}
async function saveChecklist(items){
  await saveState('checklist-'+todayKey(),items);
  const host=document.getElementById('sxChecklist');
  if(host){const tmp=document.createElement('div');tmp.innerHTML=checklistHtml();host.replaceWith(tmp.firstChild);enhance(document.getElementById('main'))}
}
window.sxTickChecklist=async function(i,done){
  const items=checklistItems();if(!items[i])return;items[i].done=done;
  await saveChecklist(items);if(done&&typeof markActive==='function')markActive();
};
window.sxAddChecklist=async function(){
  const v=(document.getElementById('sxCheckAdd')||{}).value||'';
  if(!v.trim())return;const items=checklistItems();items.push({t:v.trim().slice(0,120),done:false});
  await saveChecklist(items);
};

/* ---------- Quick Notes capture ---------- */
function quickNoteHtml(){
  const subs=subjects();
  return '<div class="card"><p class="sx-eyebrow">Quick Notes capture</p><h3>Capture a thought in 10 seconds</h3>'
  +'<label>Subject</label><select id="sxQnSubject">'+(subs.length?subs.map(s=>'<option>'+esc(s)+'</option>').join(''):'<option>General</option>')+'</select>'
  +'<label>Note</label><textarea id="sxQnBody" placeholder="Type the formula, doubt, or point you must not forget…" maxlength="4000"></textarea>'
  +'<div class="row"><button class="btn magnetic" onclick="sxSaveQuickNote()">Save to Notes</button>'
  +'<button class="btn ghost" onclick="show(\'notes\')">Open Notes</button></div>'
  +'<p class="msg" id="sxQnMsg"></p></div>';
}
window.sxSaveQuickNote=async function(){
  const body=(document.getElementById('sxQnBody')||{}).value||'';
  const subject=(document.getElementById('sxQnSubject')||{}).value||'General';
  const msg=document.getElementById('sxQnMsg');
  if(!body.trim()){if(msg){msg.className='msg err';msg.textContent='Write something first.'}return}
  try{
    await api('add-note',{subject,title:body.trim().slice(0,80),body:body.trim()});
    if(msg){msg.className='msg ok';msg.textContent='Saved to Notes under '+subject+'.'}
    document.getElementById('sxQnBody').value='';toast('Quick note saved.');
    if(typeof markActive==='function')markActive();
  }catch(e){if(msg){msg.className='msg err';msg.textContent=e.message}}
};

/* ---------- Daily Challenge (5 MCQ, once a day, saved) ---------- */
let dailyQs=null,dailyAnswers={},dailyIdx=0;
function dailyState(){return state().dailyChallenge||null}
function dailyStreak(){
  const done=new Set(state().dailyDone||[]);let n=0;const d=new Date();
  if(!done.has(d.toISOString().slice(0,10)))d.setDate(d.getDate()-1);
  while(done.has(d.toISOString().slice(0,10))){n++;d.setDate(d.getDate()-1)}
  return n;
}
function challengeTarget(){
  try{return JSON.parse(sessionStorage.getItem('sx-challenge-target')||'null')}catch(e){return null}
}
function vChallenge(el){
  if(needLogin(el))return;
  const dc=dailyState();const today=todayKey();const target=challengeTarget();
  let h='<h2>Daily Challenge</h2>';
  if(target&&target.score!=null)
    h+='<div class="card sx-target"><p class="sx-eyebrow">Friend challenge</p><h3>Beat '+esc(target.by||'your friend')+': '+esc(target.score)+' / 5</h3>'
      +'<p class="mut">Finish today\'s 5 questions and share your score back. Honest scores only — your answers are saved to your account.</p></div>';
  h+='<div class="card"><p class="sx-eyebrow">5 questions • your syllabus • once a day</p>'
  +'<h3>Challenge streak: '+dailyStreak()+' day'+(dailyStreak()===1?'':'s')+'</h3>';
  if(dc&&dc.date===today&&dc.done){
    h+='<div class="big">'+dc.score+' / 5</div><p class="mut">Today\'s challenge is done. Come back tomorrow for 5 new questions.</p>'
    +'<div class="row"><button class="btn magnetic" onclick="sxShareChallenge('+dc.score+')">Challenge a friend on WhatsApp</button>'
    +'<button class="btn ghost" onclick="sxCopyChallenge('+dc.score+')">Copy challenge link</button></div>'
    +'<div id="sxDailyReview">'+(dc.review||'')+'</div>';
  }else if(dailyQs){
    h+='<div id="sxDailyArea">'+dailyQuestionHtml()+'</div>';
  }else{
    h+='<ul class="pts"><li>5 MCQs from your subjects: '+esc(subjects().slice(0,4).join(', ')||'finish onboarding first')+'</li>'
    +'<li>Answer all 5, get score + detailed explanations, wrong ones go to Mistake Notebook.</li></ul>'
    +'<button class="btn magnetic" id="sxDailyStart" onclick="sxStartDaily()">Start today\'s challenge</button>'
    +'<p class="msg" id="sxDailyMsg"></p><div id="sxDailyArea"></div>';
  }
  h+='</div>'+streakCalHtml();
  el.innerHTML=h;
}
function dailyQuestionHtml(){
  const q=dailyQs[dailyIdx];
  return '<p><span class="tag">'+esc(q.subject||'General')+'</span> <span class="tag light">Q '+(dailyIdx+1)+' / '+dailyQs.length+'</span></p>'
  +'<div class="bar"><div style="width:'+Math.round(100*dailyIdx/dailyQs.length)+'%"></div></div>'
  +'<h3 style="color:var(--ink)">'+esc(q.q)+'</h3>'
  +'<div class="opts">'+q.options.map((o,j)=>'<button class="opt'+(dailyAnswers[dailyIdx]===j?' sel':'')+'" onclick="sxDailyPick('+j+')"><span class="badge">'+'ABCD'[j]+'</span><span class="txt">'+esc(o)+'</span></button>').join('')+'</div>'
  +'<div class="row">'
  +(dailyIdx>0?'<button class="btn ghost" onclick="sxDailyNav(-1)">Back</button>':'')
  +(dailyIdx<dailyQs.length-1
    ?'<button class="btn magnetic" onclick="sxDailyNav(1)">Next</button>'
    :'<button class="btn magnetic" onclick="sxFinishDaily()">Finish &amp; see score</button>')
  +'</div><p class="msg" id="sxDailyMsg"></p>';
}
window.sxStartDaily=async function(){
  const btn=document.getElementById('sxDailyStart');const msg=document.getElementById('sxDailyMsg');
  const subs=subjects();
  if(!subs.length){if(msg){msg.className='msg err';msg.textContent='Finish onboarding first — challenge uses your syllabus only.'}return}
  if(btn){btn.disabled=true;btn.textContent='Generating 5 questions…'}
  try{
    const d=await ai('mock-gen',{subjects:subs,count:5,context:ctx()});
    dailyQs=(d.questions||[]).map(q=>({q:q.q||'',options:q.options||[],answer:+q.answerIndex,
      explanation:q.explanation||'',subject:q.subject||subs[0],topic:q.topic||q.subject||''}))
      .filter(q=>q.q&&q.options.length===4).slice(0,5);
    if(dailyQs.length<5)throw new Error('AI returned fewer than 5 questions. Nothing faked — tap Start again.');
    dailyAnswers={};dailyIdx=0;
    vChallenge(document.getElementById('main'));enhance(document.getElementById('main'));
  }catch(e){
    if(btn){btn.disabled=false;btn.textContent='Start today\'s challenge'}
    if(msg){msg.className='msg err';msg.textContent=e.message}
  }
};
window.sxDailyPick=function(j){dailyAnswers[dailyIdx]=j;
  const a=document.getElementById('sxDailyArea');if(a)a.innerHTML=dailyQuestionHtml();enhance(document.getElementById('main'))};
window.sxDailyNav=function(dir){
  if(dir>0&&dailyAnswers[dailyIdx]==null){const m=document.getElementById('sxDailyMsg');if(m){m.className='msg err';m.textContent='Pick an answer first.'}return}
  dailyIdx=Math.max(0,Math.min(dailyQs.length-1,dailyIdx+dir));
  const a=document.getElementById('sxDailyArea');if(a)a.innerHTML=dailyQuestionHtml();enhance(document.getElementById('main'));
};
window.sxFinishDaily=async function(){
  if(dailyAnswers[dailyIdx]==null){const m=document.getElementById('sxDailyMsg');if(m){m.className='msg err';m.textContent='Pick an answer first.'}return}
  let score=0;const wrong=[];
  const review=dailyQs.map((q,i)=>{
    const ok=dailyAnswers[i]===q.answer;if(ok)score++;
    else wrong.push({q:q.q,your:q.options[dailyAnswers[i]]||'Not attempted',correct:q.options[q.answer],
      explanation:q.explanation,subject:q.subject,topic:q.topic,source:'daily-challenge'});
    return '<div class="out"><p><span class="tag '+(ok?'':'warn')+'">'+(ok?'Correct':'Wrong')+'</span> <b>Q'+(i+1)+'.</b> '+esc(q.q)+'</p>'
    +'<ul class="pts"><li><b>Your answer:</b> '+esc(q.options[dailyAnswers[i]]||'—')+'</li>'
    +'<li><b>Correct answer:</b> '+esc(q.options[q.answer])+'</li></ul>'
    +(q.explanation?'<div class="ans"><b>Detailed explanation</b>'+mdPoints(q.explanation)+'</div>':'')+'</div>';
  }).join('');
  const today=todayKey();
  const doneDays=(state().dailyDone||[]).slice();
  if(!doneDays.includes(today))doneDays.push(today);
  await saveState('dailyChallenge',{date:today,done:true,score,review:review.slice(0,60000)});
  await saveState('dailyDone',doneDays.slice(-180));
  if(wrong.length&&typeof captureMistakes==='function')await captureMistakes(wrong);
  if(typeof markActive==='function')await markActive();
  dailyQs=null;dailyAnswers={};dailyIdx=0;
  toast('Daily Challenge done: '+score+' / 5');
  vChallenge(document.getElementById('main'));enhance(document.getElementById('main'));
};
function challengeLink(score){
  const by=(profile().name||'A friend').slice(0,40);
  return SITE+'?challenge='+score+'&by='+encodeURIComponent(by)+(USER&&USER.refCode?'&ref='+encodeURIComponent(USER.refCode):'');
}
window.sxShareChallenge=function(score){
  const text='I scored '+score+'/5 in today\'s SYLLABIXAI Daily Challenge. Beat me: '+challengeLink(score);
  window.open('https://wa.me/?text='+encodeURIComponent(text),'_blank','noopener');
};
window.sxCopyChallenge=function(score){
  const link=challengeLink(score);
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(link).then(()=>toast('Challenge link copied.'));
  else toast(link);
};

/* ---------- Focus Timer (Pomodoro + stats) ---------- */
let focusTimer=null,focusLeft=25*60,focusTotal=25*60,focusRunning=false,focusMode='focus';
function focusStats(){return state().focus||{sessions:0,minutes:0,log:{}}}
function vFocus(el){
  if(needLogin(el))return;
  const st=focusStats();const todayMin=(st.log||{})[todayKey()]||0;
  el.innerHTML='<h2>Focus Timer</h2>'
  +'<div class="card sx-focus"><p class="sx-eyebrow">Pomodoro • phone down, syllabus open</p>'
  +'<div class="row sx-focus-modes">'
  +[15,25,45,60].map(m=>'<button class="chip-btn'+(focusTotal===m*60&&focusMode==='focus'?' on':'')+'" onclick="sxFocusSet('+m+')">'+m+' min</button>').join('')
  +'<button class="chip-btn'+(focusMode==='break'?' on':'')+'" onclick="sxFocusSet(5,\'break\')">Break 5</button></div>'
  +'<div class="timer" id="sxFocusTime">'+fmtClock(focusLeft)+'</div>'
  +'<div class="bar"><div id="sxFocusBar" style="width:'+(focusTotal?Math.round(100*(1-focusLeft/focusTotal)):0)+'%"></div></div>'
  +'<div class="row"><button class="btn magnetic" id="sxFocusBtn" onclick="sxFocusToggle()">'+(focusRunning?'Pause':'Start focus')+'</button>'
  +'<button class="btn ghost" onclick="sxFocusReset()">Reset</button></div>'
  +'<p class="msg" id="sxFocusMsg"></p></div>'
  +'<div class="grid"><div class="card"><h3>Today</h3><div class="big">'+todayMin+' min</div><p class="mut">Focused minutes today (completed sessions).</p></div>'
  +'<div class="card"><h3>All time</h3><div class="big">'+(st.sessions||0)+' sessions</div><p class="mut">'+(st.minutes||0)+' focused minutes total.</p></div></div>'
  +checklistHtml();
}
function fmtClock(s){s=Math.max(0,s);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
function focusPaint(){
  const t=document.getElementById('sxFocusTime');if(t)t.textContent=fmtClock(focusLeft);
  const b=document.getElementById('sxFocusBar');if(b)b.style.width=(focusTotal?Math.round(100*(1-focusLeft/focusTotal)):0)+'%';
  const btn=document.getElementById('sxFocusBtn');if(btn)btn.textContent=focusRunning?'Pause':'Start focus';
  document.title=focusRunning?(fmtClock(focusLeft)+' • Focus — SYLLABIXAI'):'SYLLABIXAI — One syllabus. One plan. No last-night panic.';
}
window.sxFocusSet=function(mins,mode){
  clearInterval(focusTimer);focusRunning=false;focusMode=mode||'focus';
  focusTotal=focusLeft=mins*60;focusPaint();
  document.querySelectorAll('.sx-focus-modes .chip-btn').forEach(b=>b.classList.toggle('on',b.textContent.trim()===(mode==='break'?'Break 5':mins+' min')));
};
window.sxFocusReset=function(){clearInterval(focusTimer);focusRunning=false;focusLeft=focusTotal;focusPaint()};
window.sxFocusToggle=function(){
  if(focusRunning){clearInterval(focusTimer);focusRunning=false;focusPaint();return}
  focusRunning=true;focusPaint();
  clearInterval(focusTimer);
  focusTimer=setInterval(async()=>{
    focusLeft--;focusPaint();
    if(focusLeft>0)return;
    clearInterval(focusTimer);focusRunning=false;
    const msg=document.getElementById('sxFocusMsg');
    if(focusMode==='focus'){
      const st=focusStats();const mins=Math.round(focusTotal/60);
      st.sessions=(st.sessions||0)+1;st.minutes=(st.minutes||0)+mins;
      st.log=st.log||{};st.log[todayKey()]=(st.log[todayKey()]||0)+mins;
      await saveState('focus',st);
      if(typeof markActive==='function')await markActive();
      toast('Focus session complete: '+mins+' minutes. Take a 5-minute break.');
      if(msg){msg.className='msg ok';msg.textContent='Session saved. Break time — tap Break 5.'}
      try{if(navigator.vibrate)navigator.vibrate([120,60,120])}catch(e){}
      vFocus(document.getElementById('main'));enhance(document.getElementById('main'));
    }else{
      toast('Break over. Back to the syllabus.');
      if(msg){msg.className='msg ok';msg.textContent='Break over. Start the next focus session.'}
      focusLeft=focusTotal;focusPaint();
    }
  },1000);
};

/* ---------- Share / Invite hub ---------- */
function vInvite(el){
  const code=USER&&USER.refCode?USER.refCode:'';
  el.innerHTML='<h2>Invite Friends</h2>'
  +'<div class="card sx-invite"><p class="sx-eyebrow">Share SYLLABIXAI</p>'
  +'<h3>One syllabus. One plan. No panic.</h3>'
  +'<p class="mut">Send this to your class group. Friends register free in under a minute'
  +(code?(' — your referral code <b>'+esc(code)+'</b> is inside the link, and joins are counted honestly ('+(USER.referrals||0)+' so far).'):'.')+'</p>'
  +'<div class="out sx-invite-preview">'+esc(shareText())+'</div>'
  +shareButtonsHtml()
  +'</div>'
  +'<div class="card"><h3>Challenge a friend</h3><p class="mut">Finish today\'s Daily Challenge, then send your score link. Your friend sees your score and tries to beat it.</p>'
  +'<button class="btn magnetic" onclick="show(\'challenge\')">Open Daily Challenge</button></div>'
  +formulaHtml();
}

/* ---------- Dashboard injection + More sheet + routing ---------- */
function dashboardExtrasHtml(){
  const dc=dailyState();const doneToday=dc&&dc.date===todayKey()&&dc.done;
  return '<div class="grid sx-dash-extras">'
  +'<div class="card sx-daily-card"><p class="sx-eyebrow">Daily Challenge</p>'
  +'<h3>'+(doneToday?('Done: '+dc.score+' / 5'):'5 questions. 2 minutes.')+'</h3>'
  +'<p class="mut">Streak: '+dailyStreak()+' day'+(dailyStreak()===1?'':'s')+(doneToday?' • New set tomorrow.':' • From your syllabus only.')+'</p>'
  +'<button class="btn magnetic" onclick="show(\'challenge\')">'+(doneToday?'View score + challenge friend':'Start challenge')+'</button></div>'
  +formulaHtml()
  +'</div>'
  +readinessHtml()
  +'<div class="grid">'+checklistHtml()+quickNoteHtml()+'</div>'
  +'<div class="card sx-share-card"><p class="sx-eyebrow">Study better together</p>'
  +'<h3>Invite your friends</h3><p class="mut">Free for Class 10/12, JEE, NEET, KCET and VTU. One tap to share.</p>'
  +shareButtonsHtml()+'</div>';
}
function injectDashboard(){
  const main=document.getElementById('main');
  if(!main||!USER||typeof TAB==='undefined'||TAB!=='dash')return;
  if(main.querySelector('.sx-dash-extras'))return;
  const tools=main.querySelector('.tools-grid');
  const wrap=document.createElement('div');wrap.innerHTML=dashboardExtrasHtml();
  if(tools)main.insertBefore(wrap,tools);else main.appendChild(wrap);
  if(window.SXRevealize)window.SXRevealize(main);
  enhance(main);
}
function injectMoreItems(){
  const grid=document.querySelector('#moreSheet .more-grid');
  if(!grid||grid.querySelector('[data-tab="challenge"]'))return;
  const items=[['challenge','DC','Daily Challenge'],['focus','FT','Focus Timer'],['invite','IN','Invite Friends']];
  items.forEach(([id,ic,label])=>{
    const b=document.createElement('button');
    b.className='more-item';b.dataset.tab=id;
    b.setAttribute('onclick',"show('"+id+"')");
    b.innerHTML='<span class="mi-ic">'+ic+'</span>'+label;
    grid.appendChild(b);
  });
}
const FEATURE_VIEWS={challenge:vChallenge,focus:vFocus,invite:vInvite};
const origShow=window.show;
window.show=function(id,arg){
  if(FEATURE_VIEWS[id]){
    closeMore();closeAccountMenu();
    TAB=id;
    if(document.body.classList.contains('drill')&&typeof exitDrill==='function')exitDrill(true);
    renderNav();
    document.querySelectorAll('#moreSheet .more-item').forEach(b=>b.classList.toggle('on',b.dataset.tab===id));
    const main=document.getElementById('main');
    main.innerHTML='';FEATURE_VIEWS[id](main);window.scrollTo(0,0);
    enhance(main);enhance(document.getElementById('nav'));
    if(window.SXRevealize)window.SXRevealize(main);
    return;
  }
  origShow(id,arg);
  if(id==='dash')setTimeout(injectDashboard,0);
};
/* Capture ?ref= and ?challenge= from shared links (first touch wins). */
try{
  const q=new URLSearchParams(location.search);
  const ref=(q.get('ref')||'').trim().toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,16);
  if(ref&&!localStorage.getItem('sx-ref'))localStorage.setItem('sx-ref',ref);
  if(q.get('challenge')!=null){
    sessionStorage.setItem('sx-challenge-target',JSON.stringify({
      score:Math.max(0,Math.min(5,parseInt(q.get('challenge'),10)||0)),
      by:(q.get('by')||'A friend').slice(0,40)}));
  }
}catch(e){}
window.sxStoredRef=function(){try{return localStorage.getItem('sx-ref')||''}catch(e){return''}};
/* Friend-challenge landing banner for guests. */
function challengeBanner(){
  const t=challengeTarget();if(!t||t.score==null)return;
  if(document.getElementById('sxChallengeBanner'))return;
  const main=document.getElementById('main');if(!main)return;
  const div=document.createElement('div');
  div.id='sxChallengeBanner';div.className='card sx-target';
  div.innerHTML='<p class="sx-eyebrow">Friend challenge</p><h3>'+esc(t.by||'A friend')+' scored '+esc(t.score)+' / 5 today</h3>'
  +'<p class="mut">Login or register free (20 seconds), finish onboarding, then beat the score in Daily Challenge.</p>'
  +'<button class="btn magnetic" onclick="show(\''+(USER?'challenge':'home')+'\')">'+(USER?'Take the challenge':'Login / Register free')+'</button>';
  main.prepend(div);
}

/* Home invite strip: share + install, right under hero (growth, honest, no fake numbers). */
function injectHomeShare(){
  const main=document.getElementById('main');
  if(!main||typeof TAB==='undefined'||TAB!=='home')return;
  if(main.querySelector('.sx-home-share'))return;
  const hero=main.querySelector('.hero');if(!hero)return;
  const div=document.createElement('div');
  div.className='card sx-share-card sx-home-share';
  div.innerHTML='<p class="sx-eyebrow">Free for every student</p>'
  +'<h3>Bring your class with you</h3><p class="mut">Class 10/12 any board, JEE, NEET, KCET, VTU — send SYLLABIXAI to your class group in one tap. Install it like an app, no Play Store needed.</p>'
  +shareButtonsHtml()
  +'<div class="row" style="margin-top:8px"><button class="btn ghost" onclick="installApp()">Install app</button>'
  +'<button class="btn ghost" onclick="show(\'invite\')">Invite Friends hub</button></div>';
  hero.after(div);
  if(window.SXRevealize)window.SXRevealize(main);
  enhance(main);
}
injectMoreItems();injectHomeShare();
const mainEl=document.getElementById('main');
if(mainEl&&'MutationObserver' in window){
  let pending=false;
  new MutationObserver(()=>{
    if(pending)return;pending=true;
    requestAnimationFrame(()=>{pending=false;injectMoreItems();injectDashboard();injectHomeShare();challengeBanner()});
  }).observe(mainEl,{childList:true});
}
setTimeout(()=>{injectMoreItems();injectDashboard();injectHomeShare();challengeBanner()},600);
})();
