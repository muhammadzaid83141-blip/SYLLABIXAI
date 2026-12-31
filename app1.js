
'use strict';
const $=id=>document.getElementById(id);
let USER=null, TAB='home', LEGAL='privacy';
const esc=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const todayKey=()=>new Date().toISOString().slice(0,10);

/* ---------- Syllabus data (embedded) ---------- */
const VTU_P=['Mathematics-I (BMATS101)','Applied Physics (BPHYS102)','Principles of Programming Using C (BPOPS103)','ESC-I (Engineering Science Course-I)','ETC/PLC-I (Emerging Technology / Programming Language Course-I)','Communicative English','Kannada / Indian Constitution','IDT / SFH (Innovation & Design Thinking / Scientific Foundations of Health)'];
const VTU_C=['Mathematics-I (BMATS101)','Applied Chemistry (BCHES102)','Computer-Aided Engineering Drawing (BCEDK103)','ESC (Engineering Science Course)','ETC (Emerging Technology Course)','Communicative English','Kannada / Indian Constitution','IDT (Innovation & Design Thinking)'];
const VTU_BRANCHES={
'CSE':[['Mathematics-III','Digital Design & Computer Organization','Data Structures & Applications','Computer Organization','Discrete Mathematical Structures','Data Structures Lab','OOP with Java'],
['Analysis & Design of Algorithms','Microcontrollers','Database Management Systems','Operating Systems','Biology for Engineers','ADA Lab','DBMS Lab'],
['Software Engineering & Project Management','Computer Networks','Theory of Computation','Elective-I','Elective-II','CN Lab','Mini Project'],
['Artificial Intelligence & Machine Learning','Web Technology','Elective-III','Elective-IV','Elective-V','AI/ML Lab','Major Project Phase-I'],
['Internet of Things','Elective-VI','Elective-VII','Major Project Phase-II','Internship / Seminar']],
'CSE-AIML':[['Mathematics-III','Digital Design & Computer Organization','Data Structures & Applications','Computer Organization','Discrete Mathematical Structures','Data Structures Lab','OOP with Java'],
['Analysis & Design of Algorithms','Microcontrollers','Database Management Systems','Operating Systems','Biology for Engineers','ADA Lab','DBMS Lab'],
['Machine Learning','Computer Networks','Theory of Computation','Elective-I','Elective-II','ML Lab','Mini Project'],
['Deep Learning','Natural Language Processing','Elective-III','Elective-IV','Elective-V','DL Lab','Major Project Phase-I'],
['Reinforcement Learning / Computer Vision','Elective-VI','Elective-VII','Major Project Phase-II','Internship / Seminar']],
'ISE':[['Mathematics-III','Digital Design & Computer Organization','Data Structures & Applications','Computer Organization','Discrete Mathematical Structures','Data Structures Lab','OOP with Java'],
['Analysis & Design of Algorithms','Microcontrollers','Database Management Systems','Operating Systems','Biology for Engineers','ADA Lab','DBMS Lab'],
['Software Engineering & Project Management','Computer Networks','Theory of Computation','Elective-I','Elective-II','CN Lab','Mini Project'],
['Artificial Intelligence & Machine Learning','Web Technology','Elective-III','Elective-IV','Elective-V','AI/ML Lab','Major Project Phase-I'],
['Information Security / IoT','Elective-VI','Elective-VII','Major Project Phase-II','Internship / Seminar']],
'ECE':[['Mathematics-III','Network Theory','Analog Electronic Circuits','Digital System Design','Computer Organization & Architecture','Analog Circuits Lab','Digital Design Lab'],
['Engineering Electromagnetics','Principles of Communication Systems','Control Systems','Signals & Systems','Biology for Engineers','Communication Lab','Control Lab'],
['Microwave & Antennas','Digital Signal Processing','VLSI Design & Technology','Elective-I','Elective-II','DSP Lab','Mini Project'],
['Embedded Systems Design','Computer Communication Networks','Elective-III','Elective-IV','Elective-V','Embedded Lab','Major Project Phase-I'],
['5G / Wireless Communication','Elective-VI','Elective-VII','Major Project Phase-II','Internship / Seminar']],
'EEE':[['Mathematics-III','Electric Circuit Analysis','Transformers & Generators','Analog Electronic Circuits','Digital System Design','Circuits Lab','Analog Lab'],
['Electromagnetic Field Theory','Transmission & Distribution','Motors & Control','Power Electronics','Biology for Engineers','Machines Lab','Power Electronics Lab'],
['Power System Analysis','Control Systems','Signals & Systems','Elective-I','Elective-II','Power Systems Lab','Mini Project'],
['Renewable Energy Systems','High Voltage Engineering','Elective-III','Elective-IV','Elective-V','Simulation Lab','Major Project Phase-I'],
['Smart Grid / Electric Vehicles','Elective-VI','Elective-VII','Major Project Phase-II','Internship / Seminar']],
'ME':[['Mathematics-III','Mechanics of Materials','Material Science & Metallurgy','Basic Thermodynamics','Manufacturing Processes','Material Testing Lab','Machine Shop'],
['Fluid Mechanics','Kinematics of Machines','Applied Thermodynamics','Mechanical Measurements & Metrology','Biology for Engineers','Fluid Mechanics Lab','Metrology Lab'],
['Design of Machine Elements-I','Dynamics of Machines','Heat Transfer','Elective-I','Elective-II','Heat Transfer Lab','Mini Project'],
['Design of Machine Elements-II','Finite Element Methods','Elective-III','Elective-IV','Elective-V','CAD/CAM Lab','Major Project Phase-I'],
['Robotics / Automobile Engineering','Elective-VI','Elective-VII','Major Project Phase-II','Internship / Seminar']],
'CE':[['Mathematics-III','Strength of Materials','Fluid Mechanics','Building Materials & Construction','Surveying','Materials Lab','Surveying Lab'],
['Analysis of Determinate Structures','Applied Hydraulics','Concrete Technology','Geotechnical Engineering-I','Biology for Engineers','Concrete Lab','Geotech Lab'],
['Analysis of Indeterminate Structures','Design of RC Elements','Transportation Engineering','Elective-I','Elective-II','Transportation Lab','Mini Project'],
['Design of Steel Elements','Environmental Engineering','Elective-III','Elective-IV','Elective-V','Environmental Lab','Major Project Phase-I'],
['Construction Management / Earthquake Engineering','Elective-VI','Elective-VII','Major Project Phase-II','Internship / Seminar']]};
const SYL={
'Class 10':['Mathematics','Science','Social Science','English','Hindi / Kannada'],
'Class 12':{Science:['Physics','Chemistry','Mathematics','Biology','English','Computer Science'],Commerce:['Accountancy','Business Studies','Economics','Mathematics','English'],Arts:['History','Political Science','Geography','Economics','English','Psychology']},
'JEE':['Physics','Chemistry','Mathematics'],
'NEET':['Physics','Chemistry','Botany','Zoology'],
'KCET':['Physics','Chemistry','Mathematics','Biology']};
const TRACKS=['Class 10','Class 12','JEE','NEET','KCET','VTU'];
const BOARDS=['Karnataka State Board','CBSE','ICSE','Other State Board'];
const GOALS=['Top the exam','9+ CGPA / 95%+','Crack entrance exam','Master DSA','Build projects','Win hackathons','Internship ready','Clear backlogs'];
const CODING=['C','C++','Python','Java','DSA','Web Development','AI / ML','App Development'];
const VTU_SEM6={
'CSE':['Machine Learning','Cloud Computing','Elective-I','Elective-II','Open Elective','ML Lab','Mini Project'],
'CSE-AIML':['Computer Vision','Reinforcement Learning','Elective-I','Elective-II','Open Elective','CV Lab','Mini Project'],
'ISE':['Machine Learning','Cloud Computing','Elective-I','Elective-II','Open Elective','ML Lab','Mini Project'],
'ECE':['Digital Communication','Embedded Systems','Elective-I','Elective-II','Open Elective','Embedded Lab','Mini Project'],
'EEE':['Power System Protection','Electric Drives','Elective-I','Elective-II','Open Elective','Drives Lab','Mini Project'],
'ME':['Design of Machine Elements-II','Finite Element Methods','Elective-I','Elective-II','Open Elective','CAD/CAM Lab','Mini Project'],
'CE':['Design of Steel Elements','Environmental Engineering','Elective-I','Elective-II','Open Elective','Environmental Lab','Mini Project']};
function normTrack(v){
  const s=String(v||'').trim().toLowerCase().replace(/[\s_-]+/g,' ');
  if(!s)return'';
  if(s.indexOf('vtu')>=0||s.indexOf('engineering')>=0)return'VTU';
  if(s==='10'||s.indexOf('class 10')>=0||s.indexOf('sslc')>=0)return'Class 10';
  if(s==='12'||s.indexOf('class 12')>=0||s.indexOf('puc')>=0)return'Class 12';
  if(s.indexOf('jee')>=0)return'JEE';
  if(s.indexOf('neet')>=0)return'NEET';
  if(s.indexOf('kcet')>=0||s==='cet')return'KCET';
  return String(v||'').trim();
}
function normBranch(v){
  const s=String(v||'').trim().toUpperCase().replace(/[\s()_-]+/g,'');
  if(s.indexOf('AIML')>=0||s.indexOf('AIANDML')>=0)return'CSE-AIML';
  if(VTU_BRANCHES[s])return s;
  if(s.indexOf('CSE')>=0||s.indexOf('COMPUTER')>=0)return'CSE';
  if(s.indexOf('ISE')>=0||s.indexOf('INFORMATION')>=0)return'ISE';
  if(s.indexOf('ECE')>=0||s.indexOf('ELECTRONICS')>=0)return'ECE';
  if(s.indexOf('EEE')>=0||s.indexOf('ELECTRICAL')>=0)return'EEE';
  if(s==='ME'||s.indexOf('MECHANICAL')>=0)return'ME';
  if(s==='CE'||s.indexOf('CIVIL')>=0)return'CE';
  return'CSE';
}
function subjectsFor(p){
  if(!p||!p.track)return[];
  const track=normTrack(p.track);
  let base=[];
  if(track==='VTU'){
    const sem=Math.min(8,Math.max(1,+p.semester||1));
    const cyc=String(p.cycle||'').trim().toUpperCase().charAt(0);
    if(sem<=2){ if(cyc!=='P'&&cyc!=='C')return[]; base=(cyc==='P'?VTU_P:VTU_C).slice(); }
    else if(sem===6){ base=(VTU_SEM6[normBranch(p.branch)]||VTU_SEM6['CSE']).slice(); }
    else{ const b=VTU_BRANCHES[normBranch(p.branch)]; const idx=sem<=5?sem-3:sem-4; base=(b[idx]||[]).slice(); }
  }else if(track==='Class 12'){ base=(SYL['Class 12'][p.stream]||SYL['Class 12'].Science).slice(); }
  else base=(SYL[track]||[]).slice();
  (p.customSubjects||[]).forEach(s=>{if(s&&!base.includes(s))base.push(s)});
  return base;
}
const profile=()=> (USER&&USER.profile)||{};
const subjects=()=>subjectsFor(profile());
const state=()=> (USER&&USER.state)||{};
const ctx=()=>{const p=profile();return [p.track,p.board,p.stream,p.branch?('Branch '+p.branch):'',p.semester?('Semester '+p.semester):'',p.cycle?(p.cycle+' cycle'):'',p.exam?('Exam '+p.exam):'',(p.weak&&p.weak.length)?('Weak: '+p.weak.join(', ')):''].filter(Boolean).join(', ')};

/* ---------- API ---------- */
const USER_CACHE_KEY='syllabixai-user-snapshot';
function cacheUserSnapshot(){
  try{
    if(!USER){localStorage.removeItem(USER_CACHE_KEY);return}
    const {email,profile,state,refCode,referrals,authMethods}=USER;
    localStorage.setItem(USER_CACHE_KEY,JSON.stringify({email,profile,state,refCode,referrals,authMethods,notes:[],files:[],mocks:[],papers:[],cards:[],syllbot:[]}));
  }catch(e){}
}
function cachedUserSnapshot(){
  try{const u=JSON.parse(localStorage.getItem(USER_CACHE_KEY)||'null');return u&&u.email?u:null}catch(e){return null}
}
async function api(action,body){
  const isGet=body===undefined;
  const timeoutMs=action==='ai'?90000:20000;
  let lastErr=null;
  for(let attempt=0;attempt<(isGet?2:1);attempt++){
    try{
      const ctl=('AbortController' in window)?new AbortController():null;
      const timer=ctl?setTimeout(()=>ctl.abort(),timeoutMs):null;
      const r=await fetch('/api/app?action='+encodeURIComponent(action),{method:isGet?'GET':'POST',headers:{'content-type':'application/json'},body:isGet?undefined:JSON.stringify(body),signal:ctl?ctl.signal:undefined});
      if(timer)clearTimeout(timer);
      const d=await r.json().catch(()=>null);
      if(!d)throw new Error('Server sent an unreadable reply ('+r.status+'). Please tap again in a minute.');
      if(!r.ok){
        if(r.status===401&&USER&&action!=='login'&&action!=='me'){
          USER=null;cacheUserSnapshot();renderNav();show('home');
          throw new Error('Session expired. Please login again — your saved work is safe.');
        }
        throw new Error(d.error||('Request failed ('+r.status+'). Please tap again.'));
      }
      if(d.user){USER=d.user;cacheUserSnapshot()}
      return d;
    }catch(e){
      lastErr=(e&&e.name==='AbortError')?new Error('Network is slow — request timed out. Check connection and tap again.'):e;
      if(!isGet||attempt===1||/Not logged in|Account not found/.test(lastErr.message))throw lastErr;
      await new Promise(r=>setTimeout(r,600));
    }
  }
  throw lastErr;
}
async function ai(kind,payload){return api('ai',Object.assign({kind},payload||{}))}
async function saveState(key,value){
  if(!USER){toast('Login first to save.');return false}
  USER.state=USER.state||{};USER.state[key]=value;
  try{await api('save-state',{key,value});return true}
  catch(e){toast('Not saved on server: '+e.message);return false}
}
function toast(m){const t=$('toast');t.textContent=m;t.classList.add('on');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('on'),3400)}
function needLogin(el){if(USER)return false;el.innerHTML='<div class="card"><h3>Login first</h3><ul class="pts"><li>This section uses your saved syllabus, notes and progress.</li><li>Login / register on Home — takes 20 seconds.</li></ul><button class="btn" onclick="show(\'home\')">Go to Home</button></div>';return true}

/* ---------- AI text -> points (safe) ---------- */
function mdPoints(text){
  const lines=String(text||'').split(/\r?\n/);let html='',inUl=false,inOl=false;
  const close=()=>{if(inUl){html+='</ul>';inUl=false}if(inOl){html+='</ol>';inOl=false}};
  const inline=s=>esc(s).replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/`([^`]+)`/g,'<b>$1</b>');
  for(let raw of lines){
    const line=raw.trim();if(!line){close();continue}
    let m;
    if(m=line.match(/^#{1,4}\s+(.*)/)){close();html+='<h4>'+inline(m[1])+'</h4>'}
    else if(m=line.match(/^[-•*]\s+(.*)/)){if(inOl){html+='</ol>';inOl=false}if(!inUl){html+='<ul class="pts">';inUl=true}html+='<li>'+inline(m[1])+'</li>'}
    else if(m=line.match(/^\d+[.)]\s+(.*)/)){if(inUl){html+='</ul>';inUl=false}if(!inOl){html+='<ol class="pts">';inOl=true}html+='<li>'+inline(m[1])+'</li>'}
    else if(/^[A-Z][^.!?]{2,60}:$/.test(line)){close();html+='<h4>'+inline(line.slice(0,-1))+'</h4>'}
    else{close();html+='<ul class="pts"><li>'+inline(line)+'</li></ul>'}
  }
  close();return html||'<ul class="pts"><li>No content returned.</li></ul>';
}
function aiOut(elId,promise,label){
  const el=$(elId);if(el)el.innerHTML='<div class="out"><b>'+esc(label||'Working…')+'</b><ul class="pts"><li>Generating detailed points for your syllabus…</li></ul></div>';
  return promise.then(d=>{
    if(el)el.innerHTML='<div class="out">'+mdPoints(d.text||'')+'</div>';
    return d;
  }).catch(e=>{
    if(el)el.innerHTML='<div class="out"><h4>Could not generate</h4><ul class="pts"><li>'+esc(e.message)+'</li><li>Nothing was saved or faked. Try again in a moment.</li></ul></div>';
    throw e;
  });
}

/* ---------- Print / PDF ---------- */
function printDoc(title,label,bodyHtml){
  const w=window.open('','_blank');
  if(!w){toast('Popup blocked — allow popups to download PDF.');return}
  w.document.write('<!doctype html><html><head><meta charset="utf-8"><title>'+esc(title)+' — SYLLABIXAI</title><style>'
  +'body{font-family:Georgia,serif;color:#0A0A0A;margin:0;padding:0 34px 40px;line-height:1.6}'
  +'.head{background:#0A0A0A;color:#FFFFFF;padding:20px 24px;margin:0 -34px 22px;display:flex;justify-content:space-between;align-items:center}'
  +'.logo{font-family:system-ui;font-weight:900;letter-spacing:.06em;font-size:22px}.logo span{background:#FFFFFF;color:#0A0A0A;border-radius:8px;padding:2px 7px;margin-left:4px}'
  +'h1{font-size:24px;margin:0 0 4px}h3{color:#0A0A0A;margin:18px 0 6px}ul,ol{padding-left:22px}li{margin:6px 0}'
  +'.label{display:inline-block;background:#FFFFFF;border:1.5px solid #0A0A0A;color:#0A0A0A;border-radius:999px;padding:3px 12px;font-family:system-ui;font-weight:700;font-size:12px}'
  +'.q{margin:16px 0;padding-bottom:12px;border-bottom:1px dashed #E4E4E7}.ans{background:#FAFAF7;border-left:4px solid #0A0A0A;padding:10px 14px;margin-top:8px}'
  +'.foot{margin-top:30px;color:#52525B;font-size:12px;font-family:system-ui;text-align:center}'
  +'@media print{.noprint{display:none}}'
  +'</style></head><body><div class="head"><div class="logo">SYLLABIX<span>AI</span></div><div>One syllabus. One plan.</div></div>'
  +'<h1>'+esc(title)+'</h1><span class="label">'+esc(label)+'</span>'
  +'<p class="noprint" style="font-family:system-ui"><button onclick="window.print()" style="background:#0A0A0A;color:#FFFFFF;border:0;border-radius:999px;padding:10px 18px;font-weight:700;cursor:pointer">Save as PDF / Print</button></p>'
  +bodyHtml+'<div class="foot">SYLLABIXAI • Generated for your syllabus • Verify important answers with your textbook / teacher</div>'
  +'<script>setTimeout(function(){window.print()},500)<\/script></body></html>');
  w.document.close();
}

/* ---------- Hold-to-confirm modal + long-press ---------- */
let holdCb=null,holdTimer=null;
function openHold(title,bodyHtml,btnText,onConfirm){
  $('hmTitle').textContent=title;$('hmBody').innerHTML=bodyHtml;$('hmHoldTxt').textContent=btnText||'HOLD TO CONFIRM';
  $('hmFill').style.width='0';holdCb=onConfirm;$('holdModal').classList.add('on');
}
function closeHold(){$('holdModal').classList.remove('on');holdCb=null;clearInterval(holdTimer);$('hmFill').style.width='0'}
(function(){
  const b=$('hmHold');let start=0;
  const begin=e=>{e.preventDefault();start=Date.now();clearInterval(holdTimer);
    holdTimer=setInterval(()=>{const p=Math.min(100,(Date.now()-start)/12);$('hmFill').style.width=p+'%';
      if(p>=100){clearInterval(holdTimer);const cb=holdCb;closeHold();if(cb)cb();}},30)};
  const end=()=>{clearInterval(holdTimer);if($('holdModal').classList.contains('on'))$('hmFill').style.width='0'};
  b.addEventListener('pointerdown',begin);b.addEventListener('pointerup',end);b.addEventListener('pointerleave',end);b.addEventListener('pointercancel',end);
})();
function longPress(el,ms,fn){
  if(!el)return;let t=null,fired=false;
  el.addEventListener('pointerdown',()=>{fired=false;t=setTimeout(()=>{fired=true;fn()},ms||700)});
  ['pointerup','pointerleave','pointercancel'].forEach(ev=>el.addEventListener(ev,()=>clearTimeout(t)));
  el.addEventListener('click',e=>{if(!fired){e.preventDefault();toast('Long-press the button first — that is step 1 of 2.')}});
}

/* ---------- Voice input ---------- */
function voiceInto(inputId,btn){
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR){toast('Voice input is not supported in this browser. Type instead.');return}
  const r=new SR();r.lang='en-IN';r.interimResults=false;
  if(btn)btn.textContent='Listening… speak now';
  r.onresult=e=>{const t=e.results[0][0].transcript;const el=$(inputId);if(el)el.value=(el.value?el.value+' ':'')+t;if(btn)btn.textContent='Voice input'};
  r.onerror=()=>{if(btn)btn.textContent='Voice input';toast('Voice input stopped. Check mic permission.')};
  r.onend=()=>{if(btn&&btn.textContent.indexOf('Listening')===0)btn.textContent='Voice input'};
  try{r.start()}catch(e){toast('Voice input could not start.')}
}
const voiceBtn=id=> (window.SpeechRecognition||window.webkitSpeechRecognition)
  ? '<button type="button" class="btn ghost small" onclick="voiceInto(\''+id+'\',this)">Voice input</button>'
  : '<span class="mut small-t">Voice input: not supported in this browser</span>';

/* ---------- Nav / routing ---------- */
const TABS=[['home','Home'],['dash','Dashboard'],['syllbot','SYLLBOT'],['papers','Papers'],['pyq','PYQ'],['notes','Notes'],['mock','Mock'],['kit','Study Kit'],['plan','Plan'],['sprint','Exam Sprint'],['mistakes','Mistakes'],['offline','Offline Pack'],['share','Share Progress'],['doubt','Doubt'],['drill','DRILL'],['profile','Profile'],['about','About Us'],['admin','Admin'],['legal','Legal']];
const MOBILE_TABS=[['home','Home'],['dash','Dash'],['syllbot','SYLLBOT'],['papers','Papers']];
const MORE_TABS=['pyq','notes','mock','kit','plan','sprint','mistakes','offline','share','doubt','drill','profile','about','admin','legal'];
function navIcon(id){
  const p={
    home:'<path d="M4 11.5 12 4l8 7.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1Z"/>',
    dash:'<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
    syllbot:'<path d="M12 3v3"/><circle cx="12" cy="3" r="1.4"/><rect x="4.5" y="7" width="15" height="12" rx="4"/><circle cx="9.2" cy="12.4" r="1.15" fill="currentColor" stroke="none"/><circle cx="14.8" cy="12.4" r="1.15" fill="currentColor" stroke="none"/><path d="M9 16.2c.9.8 1.9 1.2 3 1.2s2.1-.4 3-1.2"/>',
    papers:'<path d="M7 3h7l4 4v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z"/><path d="M14 3v4h4"/><path d="M9.5 12h5M9.5 15.5h5"/>',
    more:'<circle cx="5" cy="12" r="1.7" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.7" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.7" fill="currentColor" stroke="none"/>'
  }[id]||'';
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>';
}
/* Simple nav (2026-12-31): 5 core pills + More menu with everything else. */
const CORE_TABS=[['home','Home'],['dash','Dashboard'],['syllbot','SYLLBOT'],['papers','Papers'],['mock','Mock']];
const ACCOUNT_TABS=[['challenge','Daily Challenge'],['focus','Focus Timer'],['pyq','PYQ'],['notes','Notes'],['kit','Study Kit'],['plan','Plan'],['sprint','Exam Sprint'],['mistakes','Mistakes'],['doubt','Doubt'],['drill','DRILL'],['offline','Offline Pack'],['share','Share Progress'],['invite','Invite Friends'],['profile','Profile'],['about','About Us'],['admin','Admin'],['legal','Legal']];
function toggleAccountMenu(ev){
  if(ev)ev.stopPropagation();
  const m=document.getElementById('accountMenu');if(m)m.classList.toggle('on');
}
function closeAccountMenu(){const m=document.getElementById('accountMenu');if(m)m.classList.remove('on')}
document.addEventListener('click',e=>{if(!e.target.closest||!e.target.closest('.nav-overflow'))closeAccountMenu()});
function renderNav(){
  const desktop='<div class="nav-desktop"><div class="nav-core">'+CORE_TABS.map(([id,t])=>'<button class="'+(TAB===id?'on':'')+'" onclick="show(\''+id+'\')">'+t+'</button>').join('')+'</div>'
    +'<div class="nav-overflow"><button class="'+(ACCOUNT_TABS.some(([id])=>id===TAB)?'on':'')+'" aria-haspopup="menu" onclick="toggleAccountMenu(event)">More ▾</button>'
    +'<div class="nav-menu" id="accountMenu" role="menu">'+ACCOUNT_TABS.map(([id,t])=>'<button role="menuitem" class="'+(TAB===id?'on':'')+'" onclick="show(\''+id+'\')">'+t+'</button>').join('')+'</div></div></div>';
  const mobile='<div class="nav-mobile">'+MOBILE_TABS.map(([id,t])=>'<button class="'+(TAB===id?'on':'')+'" aria-label="'+t+'" onclick="show(\''+id+'\')">'+navIcon(id)+'<span>'+t+'</span></button>').join('')
    +'<button id="moreTabBtn" class="'+(MORE_TABS.includes(TAB)?'on':'')+'" aria-label="More sections" aria-haspopup="dialog" onclick="toggleMore()">'+navIcon('more')+'<span>More</span></button></div>';
  $('nav').innerHTML=desktop+mobile;
  document.querySelectorAll('#moreSheet .more-item').forEach(b=>b.classList.toggle('on',b.dataset.tab===TAB));
  const p=profile();
  $('who').textContent=USER?('Hi, '+(p.name||USER.email)):'Login to start';
}
function toggleMore(){
  const sh=$('moreSheet'),bd=$('moreBackdrop');if(!sh)return;
  const open=!sh.classList.contains('on');
  sh.classList.toggle('on',open);bd&&bd.classList.toggle('on',open);
  sh.setAttribute('aria-hidden',open?'false':'true');
}
function closeMore(){
  const sh=$('moreSheet'),bd=$('moreBackdrop');
  if(sh){sh.classList.remove('on');sh.setAttribute('aria-hidden','true')}
  if(bd)bd.classList.remove('on');
}
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMore()});
function show(id,arg){
  closeMore();closeAccountMenu();
  TAB=id;if(id==='legal'&&arg)LEGAL=arg;
  if(id!=='drill'&&document.body.classList.contains('drill'))exitDrill(true);
  renderNav();
  const VIEWS={home:'vHome',dash:'vDash',syllbot:'vSyllbot',papers:'vPapers',pyq:'vPYQ',notes:'vNotes',mock:'vMock',kit:'vKit',plan:'vPlan',sprint:'vSprint',mistakes:'vMistakes',offline:'vOffline',share:'vShare',doubt:'vDoubt',drill:'vDrill',profile:'vProfile',about:'vAbout',admin:'vAdmin',legal:'vLegal'};const fn=(typeof window[VIEWS[id]]==='function')?window[VIEWS[id]]:vHome;
  $('main').innerHTML='';fn($('main'));window.scrollTo(0,0);enhance($('main'));enhance($('nav'));
}
function cyclePickerHtml(){
  return '<div class="card"><h3>Pick your cycle first</h3><ul class="pts">'
  +'<li>VTU Sem 1–2 subjects depend on your cycle. No generic subjects are shown before this.</li>'
  +'<li><b>P cycle:</b> Physics stream. <b>C cycle:</b> Chemistry stream.</li></ul>'
  +'<div class="row"><button class="btn" onclick="setCycle(\'P\')">I am P cycle</button>'
  +'<button class="btn ghost" onclick="setCycle(\'C\')">I am C cycle</button></div></div>';
}
async function setCycle(c){
  try{await api('save-profile',{profile:Object.assign({},profile(),{cycle:c})});toast('Cycle saved: '+c);show(TAB)}
  catch(e){toast(e.message)}
}
function subjectOptions(sel){
  return subjects().map(s=>'<option'+(s===sel?' selected':'')+'>'+esc(s)+'</option>').join('');
}
function missingFields(){
  const p=profile(),track=normTrack(p.track),miss=[];
  if(!track)miss.push('track (Class 10 / 12 / JEE / NEET / KCET / VTU)');
  if(track==='VTU'){
    if(!p.branch)miss.push('branch');
    if(!p.semester)miss.push('semester');
    if((+p.semester||1)<=2&&!p.cycle)miss.push('P / C cycle');
  }
  if(track==='Class 12'&&!p.stream)miss.push('stream (Science / Commerce / Arts)');
  return miss;
}
function inlineOnboardingHtml(){
  const p=profile(),track=normTrack(p.track)||'VTU',sem=+p.semester||1;
  const sel=(id,label,opts,val)=>'<div><label>'+label+'</label><select id="'+id+'">'
    +opts.map(o=>'<option value="'+esc(o)+'"'+(String(val)===String(o)?' selected':'')+'>'+esc(o)+'</option>').join('')+'</select></div>';
  return '<div class="card"><h3>One step left — pick your syllabus</h3><ul class="pts">'
  +'<li>Missing: <b>'+esc(missingFields().join(', ')||'syllabus selection')+'</b>.</li>'
  +'<li>Pick below and save — subjects load here instantly, no need to go back.</li></ul>'
  +'<div class="row">'+sel('inTrack','Track',TRACKS,track)+sel('inStream','Stream (Class 12)',['Science','Commerce','Arts'],p.stream||'Science')+'</div>'
  +'<div class="row">'+sel('inBranch','VTU branch',['CSE-AIML','CSE','ISE','ECE','EEE','ME','CE'],normBranch(p.branch))
  +sel('inSem','VTU semester',[1,2,3,4,5,6,7,8],sem)+'</div>'
  +'<label>VTU cycle (Sem 1–2)</label><div class="checks">'
  +['P','C'].map(c=>'<label><input type="radio" name="inCycle" value="'+c+'"'+(String(p.cycle||'').toUpperCase().charAt(0)===c?' checked':'')+'> '+c+' cycle</label>').join('')+'</div>'
  +'<button class="btn magnetic" style="width:100%" onclick="saveInlineOnboarding()">Save &amp; load my subjects</button>'
  +'<p class="msg" id="inMsg"></p></div>';
}
async function saveInlineOnboarding(){
  const msg=$('inMsg');const track=$('inTrack').value,sem=+$('inSem').value;
  const cyc=(document.querySelector('input[name=inCycle]:checked')||{}).value||'';
  if(track==='VTU'&&sem<=2&&!cyc){msg.className='msg err';msg.textContent='Pick P cycle or C cycle first — Sem 1–2 subjects depend on it.';return}
  try{
    await api('save-profile',{profile:Object.assign({},profile(),{track,stream:$('inStream').value,branch:$('inBranch').value,semester:sem,cycle:track==='VTU'?cyc:profile().cycle})});
    if(!subjects().length){msg.className='msg err';msg.textContent='Saved, but subjects still empty — check track / semester / cycle above.';return}
    toast('Syllabus saved. Subjects loaded.');show(TAB);
  }catch(e){msg.className='msg err';msg.textContent='Not saved: '+e.message}
}
function noSubjects(el){
  if(!USER)return needLogin(el);
  if(!subjects().length){el.innerHTML=inlineOnboardingHtml();return true}
  return false;
}

/* ---------- HOME: landing + auth + branching onboarding ---------- */
let OB={};
function checksHtml(id,list,selected,otherVal){
  const sel=selected||[];
  return '<div class="checks" id="'+id+'">'
  +list.map(g=>'<label><input type="checkbox" value="'+esc(g)+'"'+(sel.includes(g)?' checked':'')+'> '+esc(g)+'</label>').join('')
  +'<label><input type="checkbox" id="'+id+'All" onchange="selectAllChecks(\''+id+'\',this)"> Select all</label></div>'
  +'<input id="'+id+'Other" placeholder="Other — add your own" value="'+esc(otherVal||'')+'">';
}
function selectAllChecks(id,box){
  document.querySelectorAll('#'+id+' input[type=checkbox]').forEach(c=>{if(c!==box)c.checked=box.checked});
}
function readChecks(id){
  const vals=[...document.querySelectorAll('#'+id+' input[type=checkbox]:checked')].map(x=>x.value).filter(v=>v&&v!=='on');
  const o=$(id+'Other')?$(id+'Other').value.trim():'';
  if(o)vals.push(o);
  return vals;
}
let OB_OWNER=null;
function vHome(el){
  const p=profile();
  const owner=USER?USER.email:'';
  if(OB_OWNER!==owner){OB={};OB_OWNER=owner}
  OB=Object.assign({track:normTrack(p.track)||'VTU',board:p.board||'Karnataka State Board',stream:p.stream||'Science',branch:normBranch(p.branch),semester:p.semester||1,cycle:String(p.cycle||'').toUpperCase().charAt(0)},OB);
  el.innerHTML=
  '<div class="hero geo-hero"><div class="geo-row" aria-hidden="true"><span class="geo-arrow"></span><span class="geo-circle orange"></span><span class="geo-dot blue"></span><span class="geo-x">×</span><span class="geo-dot green"></span></div>'
  +'<h1>one syllabus.<br>one plan.<br><span class="hero-under">no panic.</span></h1>'
  +'<div class="geo-row" aria-hidden="true"><span class="geo-semi purple"></span><span class="geo-semi green flip"></span><span class="geo-pill"></span><span class="geo-tri orange"></span><span class="geo-tri blue flip"></span></div>'
  +'<p class="hero-lead">Class 10 &amp; 12 (any board), JEE, NEET, KCET and VTU engineering. Only your syllabus — SYLLBOT chatbot, papers with detailed answers, PYQ analysis, notes AI, real mock interface, study kit, planner and ULTRA DRILL MODE.</p>'
  +'<div class="hero-cta"><button class="btn magnetic syllbot-hero" onclick="show(\'syllbot\')">'+syllbotIcon(26)+'<span class="syllbot-txt"><span>Ask SYLLBOT</span><small>Ask questions, get quiz help, and look up formulas</small></span></button></div>'
  +'<div class="chips"><span class="chip">Class 10/12</span><span class="chip">JEE</span><span class="chip">NEET</span><span class="chip">KCET</span><span class="chip">VTU</span><span class="chip solid">ULTRA DRILL</span></div></div>'
  +'<div class="grid"><div class="card"><h3>'+(USER?'Your onboarding':'Login / Register + onboarding')+'</h3>'
  +(USER?'<p class="mut">Logged in as <b>'+esc(USER.email)+'</b>. Update anything below and save — your syllabus updates everywhere.</p>'
    :'<button class="btn google-btn magnetic" id="googleBtn" onclick="googleLogin()">'+googleIcon()+'<span>Continue with Google</span></button>'
    +'<div class="auth-divider"><span>or with email</span></div>')
  +'<label>Email</label><input id="email" type="email" autocomplete="email" inputmode="email" placeholder="you@example.com" value="'+esc(USER?USER.email:'')+'"'+(USER?' disabled':' onkeydown="authEnter(event)"')+'>'
  +(USER?'':'<label>Password</label><input id="pw" type="password" autocomplete="current-password" placeholder="Min 6 characters" onkeydown="authEnter(event)">')
    /* Email OTP UI hidden until a verified sending domain is ready (backend kept). */
  +'<label>Your name</label><input id="obName" placeholder="Your name" value="'+esc(p.name||'')+'">'
  +'<label>Track</label><select id="obTrack" onchange="obChange()">'+TRACKS.map(t=>'<option'+(OB.track===t?' selected':'')+'>'+t+'</option>').join('')+'</select>'
  +'<div id="obBranchFields"></div>'
  +'<label>Exam date</label><input id="obExam" type="date" value="'+esc(p.exam||'')+'">'
  +'<label>Goals (select all that apply)</label>'+checksHtml('goals',GOALS,p.goals)
  +'<label>Coding goals (select all that apply)</label>'+checksHtml('coding',CODING,p.codingGoals)
  +'<label class="switch" style="margin:4px 0 12px"><input type="checkbox" id="codingNotNow"'+(p.codingNotNow?' checked':'')+'> Not now — skip coding goals</label>'
  +'<label>Weak subjects (from your syllabus)</label><div id="obWeak"></div>'
  +'<div class="row"><div><label>Daily target (hours)</label><input id="obHours" type="number" min="0" max="16" step="0.5" value="'+esc(p.dailyHours||3)+'"></div>'
  +'<div><label>Study reminder</label><label class="switch" style="margin-top:14px"><input type="checkbox" id="obReminder"'+(p.reminder?' checked':'')+'> Remind me daily</label></div></div>'
  +(USER
    ? '<button class="btn magnetic" style="width:100%" onclick="saveOnboarding()">Save onboarding</button>'
    : '<div class="row"><button class="btn magnetic" onclick="auth(\'login\')">Login</button><button class="btn magnetic" onclick="auth(\'register\')">Register + save onboarding</button></div>')
  +'<p class="msg" id="loginMsg"></p><p class="mut small-t" id="health"></p>'
  +'<p class="mut small-t" id="authStatus">Checking Google / OTP login…</p></div>'
  +'<div><div class="card"><h3>What you get</h3><ul class="pts">'
  +'<li><b>SYLLBOT:</b> chatbot — ask anything, answers from your notes + outside notes, labeled</li>'
  +'<li><b>Dashboard:</b> today\'s plan, Exam Sprint, streak, weak topics</li>'
  +'<li><b>Papers:</b> fetch exact sources + generate paper, Download PDF / with Answers</li>'
  +'<li><b>PYQ:</b> pattern analysis, expected topics (labeled prediction)</li>'
  +'<li><b>Notes:</b> text + PDF/JPG/PNG/WebP/DOC/PPT/TXT upload, OCR, Ask AI, flashcards + MCQ</li>'
  +'<li><b>Mock:</b> real exam interface — palette, timer, mark for review</li>'
  +'<li><b>Study Kit + Plan:</b> one-shot packs, formulas, SGPA, syllabus tracker</li>'
  +'<li><b>DRILL:</b> hold 10 seconds, black + cream, rapid revision</li></ul></div>'
  +'<div class="card"><h3>Syllabus-only promise</h3><ul class="pts">'
  +'<li>No generic subjects before onboarding.</li><li>VTU P cycle ≠ C cycle — you pick, we follow.</li>'
  +'<li>Answers detailed, symbols as signs: θ π Δ √ ∫ λ μ Ω.</li></ul></div></div></div>';
  obChange(true);
  api('health').then(h=>{const e=$('health');if(e)e.textContent='Backend: '+(h.database||'')+' • AI: '+(h.ai||'')}).catch(()=>{});
  if(!USER)api('auth-config').then(c=>{
    AUTHCFG=c;const st=$('authStatus');
    if(st)st.textContent='Google login: '+(c.google?'live':'setup pending')+' • Email + password: live.';
    const g=$('googleBtn');if(g&&!c.google){g.classList.add('pending');g.title='Google setup pending'}
  }).catch(()=>{});
}
function obChange(keep){
  if(!keep){OB.track=$('obTrack').value}
  const t=OB.track,p=profile();let h='';
  if(t==='Class 10'||t==='Class 12'){
    h+='<label>Board</label><select id="obBoard" onchange="OB.board=this.value">'+BOARDS.map(b=>'<option'+(OB.board===b?' selected':'')+'>'+b+'</option>').join('')+'</select>';
  }
  if(t==='Class 12'){
    h+='<label>Stream</label><select id="obStream" onchange="OB.stream=this.value;obWeakRender()">'+['Science','Commerce','Arts'].map(s=>'<option'+(OB.stream===s?' selected':'')+'>'+s+'</option>').join('')+'</select>';
  }
  if(t==='VTU'){
    h+='<div class="row"><div><label>Branch</label><select id="obBranchSel" onchange="OB.branch=this.value;obWeakRender()">'
      +['ISE','ECE','EEE','ME','CE','CSE','CSE-AIML'].map(b=>'<option'+(OB.branch===b?' selected':'')+'>'+b+'</option>').join('')+'</select></div>'
      +'<div><label>Semester</label><select id="obSem" onchange="OB.semester=+this.value;obChange()">'
      +[1,2,3,4,5,6,7,8].map(s=>'<option value="'+s+'"'+(+OB.semester===s?' selected':'')+'>Sem '+s+'</option>').join('')+'</select></div></div>';
    if(+OB.semester<=2){
      h+='<label>Cycle (Sem 1–2)</label><div class="checks" id="obCycle">'
        +['P','C'].map(c=>'<label><input type="radio" name="cycle" value="'+c+'"'+(OB.cycle===c?' checked':'')+' onchange="OB.cycle=this.value;obWeakRender()"> '+c+' cycle</label>').join('')+'</div>'
        +'<p class="mut small-t">P = Physics stream, C = Chemistry stream. Subjects are stream-wise.</p>';
    }
  }
  $('obBranchFields').innerHTML=h;
  obWeakRender();
}
function obWeakRender(){
  const el=$('obWeak');if(!el)return;
  const subs=subjectsFor({track:OB.track,board:OB.board,stream:OB.stream,branch:OB.branch,semester:OB.semester,cycle:OB.cycle});
  if(!subs.length){el.innerHTML='<p class="mut small-t">Pick your P / C cycle above — weak subjects come from that syllabus only.</p>';return}
  el.innerHTML=checksHtml('weak',subs,profile().weak);
}
function collectProfile(){
  const domVal=(id,fb)=>{const e=$(id);return e?e.value:fb};
  const cycEl=document.querySelector('input[name=cycle]:checked');
  return Object.assign({},profile(),{
    name:($('obName')?$('obName').value:'').trim(),
    track:domVal('obTrack',OB.track),board:domVal('obBoard',OB.board),stream:domVal('obStream',OB.stream),
    branch:domVal('obBranchSel',OB.branch),semester:+domVal('obSem',OB.semester)||1,
    cycle:cycEl?cycEl.value:OB.cycle,
    exam:domVal('obExam',profile().exam||''),goals:readChecks('goals'),
    codingGoals:($('codingNotNow')&&$('codingNotNow').checked)?[]:readChecks('coding'),codingNotNow:!!($('codingNotNow')&&$('codingNotNow').checked),
    weak:document.querySelector('#weak')?readChecks('weak'):(profile().weak||[]),
    dailyHours:+domVal('obHours',3)||3,reminder:!!($('obReminder')&&$('obReminder').checked)});
}
let AUTHCFG=null;
function googleIcon(){
  return '<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/></svg>';
}
function googleLogin(){
  if(AUTHCFG&&!AUTHCFG.google){toast('Google login setup pending — keys not added yet. Use email login.');return}
  location.href='/api/app?action=google-start'+(window.sxStoredRef&&sxStoredRef()?('&ref='+encodeURIComponent(sxStoredRef())):'');
}
let otpCooldown=null;
async function otpSend(){
  const email=$('email').value.trim();const om=$('otpMsg');const btn=$('otpSendBtn');
  if(!email||email.indexOf('@')<0){om.textContent='Enter your email above first, then tap Send OTP.';return}
  if(AUTHCFG&&!AUTHCFG.otp){om.textContent='Email OTP setup pending — keys not added yet. Use Google or email + password.';return}
  btn.disabled=true;om.textContent='Sending code to '+email+'…';
  try{
    await api('otp-send',{email});
    om.textContent='Code sent to '+email+'. Enter it above — expires in 10 minutes.';
    toast('OTP sent. Check your email.');
    let left=60;btn.textContent='Resend in '+left+'s';
    clearInterval(otpCooldown);
    otpCooldown=setInterval(()=>{left--;if(left<=0){clearInterval(otpCooldown);btn.disabled=false;btn.textContent='Send OTP'}else btn.textContent='Resend in '+left+'s'},1000);
    const c=$('otpCode');if(c)c.focus();
  }catch(e){btn.disabled=false;om.textContent=e.message}
}
async function otpVerify(){
  const email=$('email').value.trim();const code=$('otpCode').value.trim();const om=$('otpMsg');
  if(!email||code.length!==6){om.textContent='Enter email + the 6-digit code.';return}
  om.textContent='Verifying…';
  try{
    const prof=collectProfile();
    const d=await api('otp-verify',{email,code,profile:prof}); // server saves profile in same call
    toast(d.isNew?'Account created with OTP. Welcome!':'Logged in with OTP.');
    show(profile().track?'dash':'home');
  }catch(e){om.textContent=e.message}
}
async function auth(kind){
  const msg=$('loginMsg');msg.className='msg';
  const email=($('email')?$('email').value:'').trim().toLowerCase();
  const password=$('pw')?$('pw').value:'';
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){msg.className='msg err';msg.textContent='Enter a valid email address.';$('email')&&$('email').focus();return}
  if(password.length<6){msg.className='msg err';msg.textContent='Enter your password (min 6 characters).';$('pw')&&$('pw').focus();return}
  let prof=null;
  if(kind==='register'){
    prof=collectProfile();
    const problem=onboardingProblem(prof);
    if(problem){msg.className='msg err';msg.textContent=problem;return}
  }
  const btns=[...document.querySelectorAll('#main .btn')].filter(b=>/^(Login|Register)/.test(b.textContent.trim()));
  btns.forEach(b=>{b.disabled=true;b.dataset.label=b.textContent;b.textContent='Please wait…'});
  msg.textContent=kind==='register'?'Creating your account…':'Logging in…';
  try{
    // Login sends email+password only — onboarding fields can never block or overwrite it.
    await api(kind,kind==='register'?{email,password,profile:prof,ref:(window.sxStoredRef?sxStoredRef():'')}:{email,password});
    toast(kind==='register'?'Account created. Welcome!':'Logged in.');
    show(profile().track?'dash':'home');
  }catch(e){
    msg.className='msg err';
    msg.textContent=e.message
      +(/Account exists/.test(e.message)?' Tap Login with the same email + password.':'')
      +(/No account/.test(e.message)?' Tap Register + save onboarding to create it.':'')
      +(/Wrong password/.test(e.message)?' If you joined with Google, use Continue with Google above.':'');
  }finally{
    btns.forEach(b=>{b.disabled=false;if(b.dataset.label)b.textContent=b.dataset.label});
  }
}
function authEnter(ev){if(ev.key==='Enter'){ev.preventDefault();auth('login')}}
function onboardingProblem(prof){
  if(!normTrack(prof.track))return'Pick your track first.';
  if(normTrack(prof.track)==='VTU'&&(+prof.semester||1)<=2&&!prof.cycle)
    return'Pick P cycle or C cycle — VTU Sem 1–2 subjects depend on it. Not saved yet.';
  if(!subjectsFor(prof).length)return'No subjects for that selection — check track / branch / semester / cycle. Not saved yet.';
  return'';
}
async function saveOnboarding(){
  const msg=$('loginMsg');msg.className='msg';msg.textContent='';
  const prof=collectProfile();const problem=onboardingProblem(prof);
  if(problem){msg.className='msg err';msg.textContent=problem;toast(problem);return}
  try{
    await api('save-profile',{profile:prof}); // response carries server-merged profile
    if(!subjects().length)throw new Error('Saved on server but subjects came back empty — please save once more.');
    OB={};toast('Onboarding saved. Syllabus updated.');show('dash');
  }catch(e){msg.className='msg err';msg.textContent=e.message}
}

/* ---------- DASHBOARD ---------- */
function streakInfo(){
  const st=state();const days=st.activeDays||[];const today=todayKey();
  let streak=0;const d=new Date();
  if(!days.includes(today))d.setDate(d.getDate()-1);
  while(days.includes(d.toISOString().slice(0,10))){streak++;d.setDate(d.getDate()-1)}
  return {streak,activeToday:days.includes(today),freeze:!!st.streakFreeze};
}
async function markActive(){
  if(!USER)return;const days=(state().activeDays||[]).slice();const t=todayKey();
  if(!days.includes(t)){days.push(t);await saveState('activeDays',days.slice(-120))}
}
function weakTopics(){
  const counts={};
  (USER.mocks||[]).forEach(m=>{(m.topics||[]).forEach(t=>{if(t&&t.correct===false)counts[t.topic||t.subject||'General']=(counts[t.topic||t.subject||'General']||0)+1})});
  return Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,6);
}

function weakChipHtml(name,code,priority,detail){
  return '<span class="weak-chip"><b>'+esc(name)+'</b>'
    +(code?'<small>Code: '+esc(code)+'</small>':'')
    +'<span class="weak-pri">'+esc(priority)+'</span>'
    +(detail?'<small>'+esc(detail)+'</small>':'')+'</span>';
}
function subjectCodeOf(name){
  const m=String(name||'').match(/\(([^)]+)\)/);
  return m?m[1]:'';
}
function weakTopicsHtml(wt,declared){
  const mockChips=(wt||[]).map(([t,c])=>weakChipHtml(t,subjectCodeOf(t),c>=3?'High priority':(c===2?'Medium priority':'Review'),'Missed '+c+' time'+(c>1?'s':'')+' in mocks'));
  const declaredChips=(declared||[]).map(w=>weakChipHtml(w,subjectCodeOf(w),'Review',''));
  if(!mockChips.length&&!declaredChips.length)
    return '<p class="mut">No mock data yet. Finish a mock and weak topics appear here.</p>';
  const cap=6;let used=0;let h='';
  const section=(title,chips)=>{
    if(!chips.length)return'';
    const visible=chips.slice(0,Math.max(0,cap-used));
    const extra=chips.slice(visible.length);
    used+=visible.length;
    return '<div class="weak-subhead">'+title+'</div>'
      +'<div class="weak-chips">'+visible.join('')+'</div>'
      +(extra.length?'<div class="weak-chips weak-extra" data-weak-extra>'+extra.join('')+'</div>':'');
  };
  h+=section('From your mocks',mockChips);
  h+=section('Self-reported weak topics',declaredChips);
  if(mockChips.length+declaredChips.length>cap)
    h+='<button type="button" class="btn ghost small weak-more" onclick="toggleWeakMore(this)">View more</button>';
  return h;
}
function toggleWeakMore(btn){
  const card=btn.closest('.card');if(!card)return;
  const extras=card.querySelectorAll('[data-weak-extra]');
  const open=[...extras].some(e=>e.classList.contains('on'));
  extras.forEach(e=>e.classList.toggle('on',!open));
  btn.textContent=open?'View more':'View less';
}
function vDash(el){
  if(needLogin(el))return;
  const p=profile(),st=state(),subs=subjects();
  const planKey='plan-'+todayKey();
  const planItems=st[planKey]||[
    {t:'Revise weakest subject first'+(p.weak&&p.weak[0]?(': '+p.weak[0]):''),done:false},
    {t:'Solve 1 PYQ set with detailed answers',done:false},
    {t:'20 flashcards / quick points',done:false},
    {t:'1 timed mock section',done:false},
    {t:'Study target: '+(p.dailyHours||3)+' hours today',done:false}];
  const sk=streakInfo();const wt=weakTopics();
  const cards=[['syllbot','SYLLBOT','Ask questions from your notes or beyond'],['papers','Papers','Past papers + generated sets with solutions'],['mock','Mock','Real exam interface'],['notes','Notes','Upload, OCR, Ask AI, flashcards'],['drill','ULTRA DRILL','Quick 10-second rapid flash revision'],['more','More tools','PYQ, Study Kit, Plan, Sprint, Mistakes, Doubt and more']];
  const planDone=planItems.filter(i=>i.done).length, planPct=planItems.length?Math.round(planDone/planItems.length*100):0;
  const ringC=2*Math.PI*34;
  el.innerHTML='<div class="dash-hero"><div><p class="dash-hi">Hi'+(p.name?', '+esc(p.name):'')+' — ready to study?</p>'
  +'<h2 style="color:var(--c);margin:2px 0 6px">'+esc(p.track||'Your syllabus')+(p.branch?' • '+esc(p.branch):'')+(p.semester?' • Sem '+esc(p.semester):'')+(p.cycle?' • '+esc(p.cycle)+' cycle':'')+'</h2>'
  +'<p class="dash-sub">Small daily wins. Streak: <b>'+sk.streak+' day'+(sk.streak===1?'':'s')+'</b></p>'
  +'<button class="btn magnetic syllbot-hero" style="margin-top:16px" onclick="show(\'syllbot\')">'+syllbotIcon(28)+'<span class="syllbot-txt"><span>Ask SYLLBOT</span><small>Ask questions, get quiz help, and look up formulas</small></span></button>'
  +'</div>'
  +'<div class="ring-wrap" title="Today plan progress"><svg width="92" height="92" viewBox="0 0 92 92"><circle cx="46" cy="46" r="34" fill="none" stroke="rgba(255,255,255,.3)" stroke-width="10"/>'
  +'<circle cx="46" cy="46" r="34" fill="none" stroke="#FFFFFF" stroke-width="10" stroke-linecap="round" stroke-dasharray="'+ringC+'" stroke-dashoffset="'+(ringC*(1-planPct/100))+'" transform="rotate(-90 46 46)"/></svg>'
  +'<div class="ring-txt"><b>'+planPct+'%</b><small>today</small></div></div></div>'
  +(p.track==='VTU'&&(+p.semester||1)<=2&&!p.cycle?cyclePickerHtml():'')
  +(typeof dashboardPriorityHtml==='function'?dashboardPriorityHtml():'')
  +'<div class="grid">'
  +'<div class="card"><h3>Your track</h3><div class="big">'+esc(p.track||'Set track')+'</div>'
  +'<p><span class="track-tag">'+esc(p.track||'No track')+'</span>'+(p.branch?'<span class="track-tag">'+esc(p.branch)+' Sem '+esc(p.semester)+'</span>':'')+(p.cycle?'<span class="track-tag">'+esc(p.cycle)+' cycle</span>':'')+(p.board?'<span class="track-tag">'+esc(p.board)+'</span>':'')+'</p></div>'
  +'<div class="card"><h3>Streak</h3><div class="big">'+sk.streak+' day'+(sk.streak===1?'':'s')+'</div>'
  +'<ul class="pts"><li>'+(sk.activeToday?'Active today — streak safe.':'Tick one plan item today to keep the streak.')+'</li>'
  +'<li>'+(sk.freeze?'Streak freeze is on. You can turn it off in your Profile.':'Streak freeze is off. Turn it on in your Profile.')+'</li></ul></div>'
  +'<div class="card"><h3>Weak topics</h3>'+weakTopicsHtml(wt,p.weak||[])
  +'</div></div>'
  +'<div class="card"><h3>Today\'s plan</h3><p class="mut small-t">Tick each task as you finish — your progress is saved.</p><div id="planList">'
  +planItems.map((it,i)=>'<label class="tick'+(it.done?' done':'')+'"><input type="checkbox" '+(it.done?'checked':'')+' onchange="tickPlan('+i+',this.checked)"><span>'+esc(it.t)+'</span></label>').join('')
  +'</div><div class="row"><input id="planAdd" placeholder="Add your own task for today"><button class="btn" onclick="addPlanItem()">Add task</button></div></div>'
  +'<div class="card"><h3>Your syllabus subjects</h3>'
  +(subs.length?'<div class="subj-grid">'+subs.map((s,i)=>'<div class="subj-tile"><span class="subj-ic tone'+(i%6)+'">'+esc(s.replace(/^[^A-Za-z]*/,'').charAt(0)||'S')+'</span><span>'+esc(s)+'</span></div>').join('')+'</div>'
    :'<p class="mut">No subjects yet — finish onboarding / pick your cycle. No generic subjects are shown.</p>')
  +(p.track==='VTU'&&(+p.semester||1)>=3?'<p class="mut small-t">VTU 2022 scheme, best-effort subject names — verify with the official VTU scheme. Add your own subjects in Profile.</p>':'')
  +'</div>'
  + '<div class="tools-grid">'+cards.map(([id,t,d],i)=>'<div class="card sec-card" onclick="'+(id==='more'?'toggleMore()':'show(\''+id+'\')')+'"><span class="sec-ic tone'+(i%6)+'">'+esc(t.charAt(0))+'</span><div><h3>'+t+'</h3><p class="mut">'+d+'</p></div></div>').join('')+'</div>';
  window._planItems=planItems;window._planKey=planKey;
}
async function tickPlan(i,done){
  window._planItems[i].done=done;
  await saveState(window._planKey,window._planItems);
  if(done)await markActive();
  vDash($('main'));enhance($('main'));
}
async function addPlanItem(){
  const v=$('planAdd').value.trim();if(!v)return;
  window._planItems.push({t:v,done:false});
  await saveState(window._planKey,window._planItems);
  vDash($('main'));enhance($('main'));
}

/* ---------- PAPERS ---------- */
let curPaper=null;
function normalizePaper(d,subject){
  let obj=d.paper||d.generatedPaper||null;
  if(!obj&&d.text){
    const t=String(d.text).trim();
    const jsonStr=t.replace(/^```(?:json)?/i,'').replace(/```$/,'').trim();
    try{obj=JSON.parse(jsonStr)}catch(e){
      const s=jsonStr.indexOf('{'),e2=jsonStr.lastIndexOf('}');
      if(s>=0&&e2>s){try{obj=JSON.parse(jsonStr.slice(s,e2+1))}catch(e3){}}
    }
    if(!obj)return{title:subject+' — Model Paper',subject,label:'AI-generated model paper (text format)',text:t,questions:[]};
  }
  if(!obj)return{title:subject+' — Model Paper',subject,label:'AI-generated model paper',text:'',questions:[]};
  let qs=obj.questions||obj.items||[];
  if(!qs.length&&Array.isArray(obj.sections))obj.sections.forEach(sec=>{(sec.questions||[]).forEach(q=>qs.push(Object.assign({section:sec.title||sec.name||''},q)))});
  qs=qs.map(q=>typeof q==='string'?{q,marks:'',answer:''}:{
    q:q.q||q.question||q.text||'',marks:q.marks||q.mark||'',
    answer:q.answer||q.detailedAnswer||q.solution||'',section:q.section||''});
  return{title:obj.title||(subject+' — Model Paper'),subject:obj.subject||subject,
    label:obj.label||'AI-generated model paper — not an official paper',text:obj.text||'',questions:qs,at:Date.now()};
}
function paperHtml(paper,withAnswers){
  if(paper.questions&&paper.questions.length){
    return paper.questions.map((q,i)=>
      '<div class="q"><b>Q'+(i+1)+'.</b> '+esc(q.q)+(q.marks?' <span class="tag light">'+esc(q.marks)+' marks</span>':'')
      +(q.section?' <span class="tag light">'+esc(q.section)+'</span>':'')
      +(withAnswers?'<div class="ans"><b>Detailed answer</b>'+mdPoints(q.answer||'Answer not included in this paper.')+'</div>':'')
      +'</div>').join('');
  }
  return mdPoints(paper.text||'No paper content.');
}
function vPapers(el){
  if(noSubjects(el))return;
  const saved=USER.papers||[];
  el.innerHTML='<h2>Question Papers</h2>'
  +'<div class="card"><h3>Your subjects only</h3><ul class="pts">'
  +'<li><b>Fetch exact:</b> real source links for this subject (honest label — we show sources, we do not fake a paper).</li>'
  +'<li><b>Generate paper:</b> AI model paper for your syllabus, with detailed answers.</li>'
  +'<li>Every paper: <b>Download PDF</b> and <b>Download with Answers</b>.</li></ul>'
  +'<label>Search subject</label><input id="paperSearch" placeholder="Type to filter subjects…" oninput="filterSubjects(\'paperSubjects\',this.value)">'
  +'<div id="paperSubjects">'+subjects().map(s=>'<div class="subj" data-name="'+esc(s.toLowerCase())+'"><b>'+esc(s)+'</b><span class="row" style="flex:0 1 auto">'
    +'<button class="btn small ghost" onclick="fetchPaper(\''+esc(s).replace(/'/g,"\\'")+'\')">Fetch exact</button>'
    +'<button class="btn small" onclick="genPaper(\''+esc(s).replace(/'/g,"\\'")+'\')">Generate paper</button></span></div>').join('')+'</div>'
  +'<div id="paperOut"></div></div>'
  +'<div class="card"><h3>Saved papers ('+saved.length+')</h3>'
  +(saved.length?saved.map((p,i)=>'<div class="subj"><span><b>'+esc(p.title||p.subject||'Paper')+'</b><br><span class="mut small-t">'+esc(p.label||'Saved paper')+(p.at?' • '+new Date(p.at).toLocaleDateString():'')+'</span></span>'
    +'<span class="row" style="flex:0 1 auto"><button class="btn small ghost" onclick="viewSavedPaper('+i+')">View</button>'
    +'<button class="btn small" onclick="downloadSavedPaper('+i+',false)">Download PDF</button>'
    +'<button class="btn small" onclick="downloadSavedPaper('+i+',true)">Download with Answers</button></span></div>').join('')
    :'<p class="mut">No saved papers yet. Generate one above — it saves to your account.</p>')
  +'</div>';
}
function filterSubjects(boxId,q){
  q=q.toLowerCase();
  document.querySelectorAll('#'+boxId+' .subj').forEach(d=>{d.style.display=d.dataset.name.includes(q)?'':'none'});
}
async function fetchPaper(subject){
  const out=$('paperOut');
  out.innerHTML='<div class="out"><b>Fetching exact sources for '+esc(subject)+'…</b></div>';
  try{
    const d=await api('fetch-paper',{subject,context:ctx()});
    const sources=d.sources||[];
    out.innerHTML='<div class="out"><h4>'+esc(subject)+' — exact paper sources</h4>'
    +'<p><span class="tag warn">Honest label</span> These are real source links found for your subject. Open them to get the exact paper — SYLLABIXAI does not claim these are hosted here.</p>'
    +(sources.length?sources.map(s=>'<a class="src" href="'+esc(s.url)+'" target="_blank" rel="noopener">'+esc(s.title||s.url)+'<small>'+esc(s.url)+'</small></a>').join('')
      :'<ul class="pts"><li>No sources returned for this subject.</li><li>Try Generate paper for a model paper instead.</li></ul>')
    +'</div>';
  }catch(e){
    out.innerHTML='<div class="out"><h4>Fetch exact failed</h4><ul class="pts"><li>'+esc(e.message)+'</li><li>No fake sources shown. Try Generate paper instead.</li></ul></div>';
  }
}
async function genPaper(subject){
  const out=$('paperOut');
  out.innerHTML='<div class="out"><b>Generating '+esc(subject)+' paper…</b><ul class="pts"><li>Questions + detailed answers, symbols as signs θ π Δ √.</li></ul></div>';
  try{
    const d=await ai('paper-json',{subject,context:ctx(),mode:'model-with-answers'});
    curPaper=normalizePaper(d,subject);
    out.innerHTML='<div class="qpaper"><h3 style="color:var(--b);margin-top:0">'+esc(curPaper.title)+'</h3>'
    +'<p><span class="tag warn">'+esc(curPaper.label)+'</span></p>'
    +paperHtml(curPaper,false)
    +'<div class="row" style="margin-top:16px"><button class="btn" onclick="printCurPaper(false)">Download PDF</button>'
    +'<button class="btn" onclick="printCurPaper(true)">Download with Answers</button>'
    +'<button class="btn ghost" onclick="togglePaperAnswers(this)">Show answers here</button></div>'
    +'<div id="paperAnswers" style="display:none">'+paperHtml(curPaper,true)+'</div></div>';
    try{await api('save-paper',{paper:curPaper});toast('Paper saved to your account.')}
    catch(e){toast('Paper generated but NOT saved: '+e.message)}
  }catch(e){
    out.innerHTML='<div class="out"><h4>Paper generation failed</h4><ul class="pts"><li>'+esc(e.message)+'</li></ul></div>';
  }
}
function togglePaperAnswers(btn){
  const a=$('paperAnswers');const open=a.style.display==='none';
  a.style.display=open?'block':'none';btn.textContent=open?'Hide answers':'Show answers here';
}
function printCurPaper(withAnswers){
  if(!curPaper)return;
  printDoc(curPaper.title,(withAnswers?'With detailed answers • ':'Questions only • ')+curPaper.label,paperHtml(curPaper,withAnswers));
}
function savedPaperNorm(i){
  const p=(USER.papers||[])[i];if(!p)return null;
  if(p.questions||p.text)return normalizePaper({paper:p},p.subject||'Paper');
  return{title:p.title||((p.subject||'Paper')+' — Paper'),subject:p.subject,label:p.label||'Saved paper',text:p.text||'',questions:[]};
}
function viewSavedPaper(i){
  curPaper=savedPaperNorm(i);if(!curPaper)return;
  $('paperOut').innerHTML='<div class="qpaper"><h3 style="color:var(--b);margin-top:0">'+esc(curPaper.title)+'</h3>'
  +'<p><span class="tag warn">'+esc(curPaper.label)+'</span></p>'+paperHtml(curPaper,false)
  +'<div class="row" style="margin-top:16px"><button class="btn" onclick="printCurPaper(false)">Download PDF</button>'
  +'<button class="btn" onclick="printCurPaper(true)">Download with Answers</button>'
  +'<button class="btn ghost" onclick="togglePaperAnswers(this)">Show answers here</button></div>'
  +'<div id="paperAnswers" style="display:none">'+paperHtml(curPaper,true)+'</div></div>';
  const _po=$('paperOut');if(_po&&_po.scrollIntoView)_po.scrollIntoView({behavior:'smooth'});
}
function downloadSavedPaper(i,withAnswers){
  const p=savedPaperNorm(i);if(!p)return;
  printDoc(p.title,(withAnswers?'With detailed answers • ':'Questions only • ')+p.label,paperHtml(p,withAnswers));
}

/* ---------- PYQ ---------- */
function vPYQ(el){
  if(noSubjects(el))return;
  el.innerHTML='<h2>PYQ — Previous Year Questions</h2>'
  +'<div class="card"><h3>Analyse your subject</h3><ul class="pts">'
  +'<li>Pattern, repeated topics, weightage — in points.</li>'
  +'<li><b>Expected topics are a prediction</b>, labeled as such. Not a guarantee.</li>'
  +'<li>For exact PYQ papers, use Papers → Fetch exact.</li></ul>'
  +'<label>Search subject</label><input placeholder="Type to filter subjects…" oninput="filterSubjects(\'pyqSubjects\',this.value)">'
  +'<div id="pyqSubjects">'+subjects().map(s=>'<div class="subj" data-name="'+esc(s.toLowerCase())+'"><b>'+esc(s)+'</b>'
    +'<span class="row" style="flex:0 1 auto"><button class="btn small" onclick="pyqIntel(\''+esc(s).replace(/'/g,"\\'")+'\')">Analyse PYQ</button>'
    +'<button class="btn small ghost" onclick="show(\'papers\')">Fetch exact paper</button></span></div>').join('')+'</div>'
  +'<div id="pyqOut"></div></div>';
}
async function pyqIntel(subject){
  try{
    const d=await aiOut('pyqOut',ai('pyq-intel',{subject,context:ctx()}),'Analysing PYQ pattern — '+subject);
    const out=$('pyqOut');
    out.innerHTML='<p style="margin-top:12px"><span class="tag warn">Expected topics = prediction, not guarantee</span></p>'+out.innerHTML
    +'<div class="row" style="margin-top:12px"><button class="btn" onclick="printDoc(\''+esc(subject).replace(/'/g,"\\'")+' — PYQ Analysis\',\'PYQ intel • expected = prediction\',document.querySelector(\'#pyqOut .out\').innerHTML)">Download PDF</button></div>';
    return d;
  }catch(e){}
}

/* ---------- NOTES ---------- */
let noteSearch='';
function fileB64(file){return new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]);r.onerror=()=>rej(new Error('Could not read file'));r.readAsDataURL(file)})}
function vNotes(el){
  if(needLogin(el))return;
  const notes=USER.notes||[],files=USER.files||[];
  const q=noteSearch.toLowerCase();
  const fNotes=notes.filter(n=>!q||((n.subject||'')+' '+(n.body||'')).toLowerCase().includes(q));
  const fFiles=files.filter(f=>!q||((f.name||'')+' '+(f.subject||'')).toLowerCase().includes(q));
  el.innerHTML='<h2>Notes</h2><div class="grid"><div>'
  +'<div class="card"><h3>Add text note</h3>'
  +'<label>Subject</label><select id="nSub">'+subjectOptions()+'<option>General</option></select>'
  +'<label>Note</label><textarea id="nBody" rows="5" placeholder="Write in points — one point per line"></textarea>'
  +'<button class="btn" onclick="addNote()">Save note</button></div>'
  +'<div class="card"><h3>Upload note file</h3><ul class="pts">'
  +'<li>PDF, JPG, PNG, WebP, DOC/DOCX, PPT/PPTX, TXT, MD, CSV and more.</li>'
  +'<li><b>Max 3.5 MB per file</b> — honest limit of the storage. Bigger files are rejected, not silently cut.</li>'
  +'<li>TXT/MD/CSV text is extracted on your device. Images: use OCR after upload.</li></ul>'
  +'<label>Subject</label><select id="fSub">'+subjectOptions()+'<option>General</option></select>'
  +'<input id="nFile" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,.gif,.doc,.docx,.ppt,.pptx,.txt,.md,.csv,.xls,.xlsx">'
  +'<button class="btn" onclick="uploadNoteFile()">Upload &amp; store</button><p class="msg" id="upMsg"></p></div>'
  +'<div class="card"><h3>Ask your notes (AI)</h3>'
  +'<label>Question</label><input id="ask" placeholder="e.g. tell all about IEC">'
  +'<div class="row"><div><label>Answer mode</label><select id="askMode"><option value="simple">Simple</option><option value="2-mark">2-mark</option><option value="5-mark">5-mark</option><option value="10-mark">10-mark</option></select></div>'
  +'<div style="display:flex;align-items:flex-end;gap:8px;padding-bottom:12px">'+voiceBtn('ask')+'</div></div>'
  +'<button class="btn magnetic" onclick="askNotes()">Ask AI</button><div id="askOut"></div></div>'
  +'</div><div>'
  +'<div class="card"><h3>Your notes &amp; files</h3>'
  +'<label>Search notes</label><input id="noteSearch" placeholder="Search subject or text…" value="'+esc(noteSearch)+'" oninput="noteSearch=this.value;vNotes(document.getElementById(\'main\'));enhance(document.getElementById(\'main\'));var s=document.getElementById(\'noteSearch\');s.focus();s.setSelectionRange(s.value.length,s.value.length)">'
  +'<div id="noteList">'
  +(fNotes.length?fNotes.map(n=>'<div class="note"><b>'+esc(n.subject||'General')+'</b> <span class="mut small-t">'+(n.at?new Date(n.at).toLocaleDateString():'')+'</span>'
    +'<div class="body">'+esc(n.body)+'</div>'
    +'<div class="row" style="margin-top:8px"><button class="btn small ghost" onclick="editNoteUI(\''+esc(n.id)+'\')">Edit</button>'
    +'<button class="btn small dark" onclick="deleteNoteUI(\''+esc(n.id)+'\')">Delete</button></div>'
    +'<div id="edit-'+esc(n.id)+'"></div></div>').join(''):'<p class="mut">No text notes'+(q?' match your search':' yet')+'.</p>')
  +(fFiles.length?fFiles.map(f=>'<div class="note"><b>'+esc(f.name)+'</b><br><span class="mut small-t">'+esc(f.subject||'General')+' • '+Math.round((f.size||0)/1024)+' KB'+(f.textContent?' • text extracted ('+f.textContent.length+' chars)':'')+'</span>'
    +(f.textContent?'<div class="body" style="max-height:120px;overflow:auto">'+esc(f.textContent.slice(0,1200))+'</div>':'')
    +'<div class="row" style="margin-top:8px"><button class="btn small ghost" onclick="previewFile(\''+esc(f.id)+'\')">Preview</button>'
    +'<button class="btn small" onclick="downloadFileUI(\''+esc(f.id)+'\')">Download</button>'
    +(/^image\//.test(f.mime||'')?'<button class="btn small ghost" onclick="ocrFile(\''+esc(f.id)+'\',this)">OCR to text</button>':'')
    +'<button class="btn small ghost" onclick="renameFileUI(\''+esc(f.id)+'\',\''+esc(f.name).replace(/'/g,"\\'")+'\')">Rename</button>'
    +'<button class="btn small dark" onclick="deleteFileUI(\''+esc(f.id)+'\',\''+esc(f.name).replace(/'/g,"\\'")+'\')">Delete</button></div>'
    +'<div id="fileOut-'+esc(f.id)+'"></div></div>').join(''):'')
  +'</div></div>'
  +'<div class="card"><h3>Flashcards + MCQ from your notes</h3><ul class="pts">'
  +'<li>Pick a subject — cards are generated from that subject + your saved notes text.</li>'
  +'<li>Review with Again / Good / Easy — spaced intervals are saved to your account.</li></ul>'
  +'<label>Subject</label><select id="cardSub">'+subjectOptions()+'<option>General</option></select>'
  +'<button class="btn" onclick="genCards()">Generate flashcards + MCQ</button><div id="cardOut"></div></div>'
  +'</div></div>';
  renderSavedCards();
}
async function addNote(){
  try{await api('add-note',{subject:$('nSub').value,body:$('nBody').value});await markActive();toast('Note saved.');vNotes($('main'));enhance($('main'))}
  catch(e){toast(e.message)}
}
function editNoteUI(id){
  const n=(USER.notes||[]).find(x=>x.id===id);if(!n)return;
  $('edit-'+id).innerHTML='<label>Subject</label><input id="es-'+id+'" value="'+esc(n.subject||'')+'">'
  +'<label>Note</label><textarea id="eb-'+id+'" rows="5">'+esc(n.body||'')+'</textarea>'
  +'<div class="row"><button class="btn small" onclick="saveEditNote(\''+id+'\')">Save changes</button>'
  +'<button class="btn small ghost" onclick="vNotes(document.getElementById(\'main\'));enhance(document.getElementById(\'main\'))">Cancel</button></div>';
}
async function saveEditNote(id){
  try{await api('edit-note',{id,subject:$('es-'+id).value,body:$('eb-'+id).value});toast('Note updated.');vNotes($('main'));enhance($('main'))}
  catch(e){toast('Not updated: '+e.message)}
}
function deleteNoteUI(id){
  openHold('Delete this note?','<ul class="pts"><li>This permanently deletes the note from your account.</li><li>Hold the button to confirm. Cancel does nothing.</li></ul>','HOLD TO DELETE NOTE',async()=>{
    try{await api('delete-note',{id});toast('Note deleted.');vNotes($('main'));enhance($('main'))}catch(e){toast(e.message)}
  });
}
async function uploadNoteFile(){
  const f=$('nFile').files[0];const msg=$('upMsg');
  if(!f){msg.className='msg err';msg.textContent='Choose a file first.';return}
  if(f.size>3.5*1024*1024){msg.className='msg err';msg.textContent='File is '+(f.size/1048576).toFixed(1)+' MB. Max is 3.5 MB — compress it or split it, then upload.';return}
  msg.className='msg';msg.textContent='Uploading…';
  try{
    let textContent='';
    if(/\.(txt|md|csv)$/i.test(f.name)||/^text\//.test(f.type)){textContent=(await f.text()).slice(0,60000)}
    await api('upload-file',{name:f.name,mime:f.type||'application/octet-stream',subject:$('fSub').value,dataBase64:await fileB64(f),textContent});
    await markActive();toast('Stored safely in your account.');vNotes($('main'));enhance($('main'));
  }catch(e){msg.className='msg err';msg.textContent=e.message}
}
async function getFileData(id){return api('download-file',{id})}
async function downloadFileUI(id){
  try{const d=await getFileData(id);const a=document.createElement('a');
    a.href='data:'+(d.mime||'application/octet-stream')+';base64,'+d.dataBase64;a.download=d.name||'file';a.click()}
  catch(e){toast(e.message)}
}
async function previewFile(id){
  const out=$('fileOut-'+id);out.innerHTML='<p class="mut">Loading preview…</p>';
  try{
    const d=await getFileData(id);const mime=d.mime||'';
    if(/^image\//.test(mime))out.innerHTML='<img alt="'+esc(d.name)+'" style="max-width:100%;border-radius:12px" src="data:'+mime+';base64,'+d.dataBase64+'">';
    else if(mime==='application/pdf')out.innerHTML='<iframe title="PDF preview" style="width:100%;height:420px;border:1px solid var(--line);border-radius:12px" src="data:application/pdf;base64,'+d.dataBase64+'"></iframe>';
    else if(d.textContent)out.innerHTML='<div class="out">'+mdPoints(d.textContent.slice(0,4000))+'</div>';
    else out.innerHTML='<p class="mut">No in-browser preview for this file type — use Download.</p>';
  }catch(e){out.innerHTML='<p class="msg err">'+esc(e.message)+'</p>'}
}
async function ocrFile(id,btn){
  const out=$('fileOut-'+id);btn.disabled=true;btn.textContent='OCR running…';
  try{
    const d=await getFileData(id);
    const r=await ai('ocr',{imageBase64:d.dataBase64,imageMime:d.mime});
    const text=r.text||'';
    out.innerHTML='<div class="out"><h4>OCR text</h4>'+mdPoints(text)
    +'<div class="row" style="margin-top:10px"><button class="btn small" onclick="saveOcrNote(\''+id+'\')">Save OCR text as note</button></div></div>';
    window._ocrText=text;
    const f=(USER.files||[]).find(x=>x.id===id);window._ocrSubject=f?f.subject:'General';
  }catch(e){out.innerHTML='<p class="msg err">OCR failed: '+esc(e.message)+'</p>'}
  btn.disabled=false;btn.textContent='OCR to text';
}