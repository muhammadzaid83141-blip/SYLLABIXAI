async function saveOcrNote(){
  try{await api('add-note',{subject:window._ocrSubject||'General',body:window._ocrText||''});toast('OCR text saved as note.');vNotes($('main'));enhance($('main'))}
  catch(e){toast(e.message)}
}
function renameFileUI(id,name){
  $('fileOut-'+id).innerHTML='<label>New name</label><input id="rn-'+id+'" value="'+esc(name)+'">'
  +'<div class="row"><button class="btn small" onclick="saveRenameFile(\''+id+'\')">Save name</button>'
  +'<button class="btn small ghost" onclick="vNotes(document.getElementById(\'main\'));enhance(document.getElementById(\'main\'))">Cancel</button></div>';
}
async function saveRenameFile(id){
  try{await api('rename-file',{id,name:$('rn-'+id).value.trim()});toast('File renamed.');vNotes($('main'));enhance($('main'))}
  catch(e){toast('Not renamed: '+e.message)}
}
function deleteFileUI(id,name){
  openHold('Delete this file?','<ul class="pts"><li><b>'+esc(name)+'</b> will be permanently deleted from your account.</li><li>Hold to confirm. Cancel does nothing.</li></ul>','HOLD TO DELETE FILE',async()=>{
    try{await api('delete-file',{id});toast('File deleted.');vNotes($('main'));enhance($('main'))}catch(e){toast(e.message)}
  });
}
async function askNotes(){
  const q=$('ask').value.trim();if(!q){toast('Type a question first.');return}
  try{
    await aiOut('askOut',ai('ask-notes',{question:q,mode:$('askMode').value,context:ctx()}),'Asking your notes…');
    const mine=[...(USER.notes||[]).map(n=>n.subject),...(USER.files||[]).filter(f=>f.textContent).map(f=>f.name)];
    $('askOut').innerHTML+='<p class="mut small-t">Sources checked: your saved notes'+(mine.length?' ('+esc([...new Set(mine)].slice(0,6).join(', '))+')':' (none saved yet — answer is from syllabus knowledge)')+'.</p>';
  }catch(e){}
}
/* Flashcards + MCQ with spaced review */
let deck=[],deckIdx=0,deckFlipped=false;
async function genCards(){
  const subject=$('cardSub').value;
  const sourceText=[...(USER.notes||[]).filter(n=>n.subject===subject).map(n=>n.body),
    ...(USER.files||[]).filter(f=>f.subject===subject&&f.textContent).map(f=>f.textContent)].join('\n').slice(0,12000);
  $('cardOut').innerHTML='<div class="out"><b>Generating cards for '+esc(subject)+'…</b></div>';
  try{
    const d=await ai('cards',{subject,sourceText,context:ctx()});
    let cards=d.cards||[];
    if(!cards.length&&d.text){try{cards=JSON.parse(d.text.replace(/^```(?:json)?/i,'').replace(/```$/,''))}catch(e){}}
    if(!cards.length)throw new Error('No cards returned. Try again or add notes for this subject first.');
    deck=cards.map(c=>({front:c.front||c.q||c.question||'',back:c.back||c.a||c.answer||'',
      options:c.options||c.o||null,answer:(c.answerIndex!=null?c.answerIndex:c.aIndex),subject}));
    deckIdx=0;deckFlipped=false;
    await saveState('deck',{subject,cards:deck,at:Date.now()});
    renderDeck();
  }catch(e){$('cardOut').innerHTML='<div class="out"><h4>Cards failed</h4><ul class="pts"><li>'+esc(e.message)+'</li></ul></div>'}
}
function renderSavedCards(){
  const saved=state().deck;
  if(saved&&saved.cards&&saved.cards.length&&!deck.length){deck=saved.cards;deckIdx=0;renderDeck('Saved deck — '+saved.subject)}
}
function renderDeck(label){
  const out=$('cardOut');if(!out||!deck.length)return;
  if(deckIdx>=deck.length){
    out.innerHTML='<div class="out"><h4>Deck finished</h4><ul class="pts"><li>Review schedule saved. Come back when cards are due.</li></ul>'
    +'<button class="btn" onclick="deckIdx=0;deckFlipped=false;renderDeck()">Review again</button></div>';return;
  }
  const c=deck[deckIdx];
  const sched=(state().cardSchedule||{})[c.subject+'|'+c.front];
  let h='<p class="mut small-t">'+esc(label||'Flashcards + MCQ')+' • Card '+(deckIdx+1)+' / '+deck.length+(sched?' • next due '+esc(sched.due):'')+'</p>';
  if(c.options&&c.options.length){
    h+='<div class="flash"><div>'+esc(c.front)+'</div></div><div class="opts">'
      +c.options.map((o,j)=>'<button class="opt" onclick="answerCard(this,'+j+')"><span class="badge">'+'ABCD'[j]+'</span><span class="txt">'+esc(o)+'</span></button>').join('')+'</div>'
      +'<div id="cardExplain"></div>';
  }else{
    h+='<div class="flash" onclick="deckFlipped=!deckFlipped;renderDeck()"><div>'+esc(deckFlipped?c.back:c.front)+'</div>'
      +'<div class="mut small-t" style="margin-top:12px">'+(deckFlipped?'Tap to see question':'Tap to flip — answer')+'</div></div>';
  }
  h+='<div class="row" style="margin-top:12px">'
    +'<button class="btn dark" onclick="rateCard(0)">Again (10 min)</button>'
    +'<button class="btn" onclick="rateCard(1)">Good (1 day)</button>'
    +'<button class="btn ghost" onclick="rateCard(2)">Easy (4 days)</button></div>';
  out.innerHTML=h;enhance(out);
}
function answerCard(btn,j){
  const c=deck[deckIdx];const correct=(c.answer!=null?+c.answer:-1);
  document.querySelectorAll('#cardOut .opt').forEach((b,k)=>{
    b.disabled=true;
    if(k===correct)b.classList.add('right');else if(k===j)b.classList.add('wrong');
  });
  $('cardExplain').innerHTML='<div class="out">'+(j===correct?'<h4>Correct</h4>':'<h4>Not quite</h4>')+mdPoints(c.back||'')+'</div>';
}
async function rateCard(level){
  const c=deck[deckIdx];const mins=[10,1440,5760][level];
  const sched=Object.assign({},state().cardSchedule||{});
  const key=c.subject+'|'+c.front;const prev=sched[key]||{reps:0};
  sched[key]={due:new Date(Date.now()+mins*60000).toISOString().slice(0,16).replace('T',' '),reps:prev.reps+1,level};
  await saveState('cardSchedule',sched);
  await markActive();
  deckIdx++;deckFlipped=false;renderDeck();
}

/* ---------- MOCK ---------- */
let mock=null,mockTimer=null;
function vMock(el){
  if(noSubjects(el))return;
  const mocks=USER.mocks||[];
  const last=mocks[0];
  el.innerHTML='<h2>Mock Test</h2><div id="mockArea">'
  +'<div class="card"><h3>Create your own test</h3><ul class="pts">'
  +'<li>Pick subjects from your syllabus, question count and minutes.</li>'
  +'<li>Real exam interface: instructions → 3-2-1 → timer, palette, Save &amp; Next, Mark for Review.</li></ul>'
  +'<label>Subjects (select all that apply)</label><div class="checks" id="mockSubs">'
  +subjects().map(s=>'<label><input type="checkbox" value="'+esc(s)+'"> '+esc(s)+'</label>').join('')
  +'<label><input type="checkbox" onchange="selectAllChecks(\'mockSubs\',this)"> Select all</label></div>'
  +'<div class="row"><div><label>Questions</label><select id="mockCount"><option>10</option><option selected>20</option><option>30</option><option>50</option></select></div>'
  +'<div><label>Minutes</label><select id="mockMins"><option>10</option><option selected>20</option><option>30</option><option>60</option><option>90</option></select></div></div>'
  +'<button class="btn magnetic" onclick="startMockGen()">Generate test</button><p class="msg" id="mockMsg"></p></div>'
  +'<div class="card"><h3>Mock series — your progress</h3>'
  +(mocks.length
    ? '<ul class="pts">'+mocks.slice(0,10).map((m,i)=>{
        const pct=m.total?Math.round(100*m.score/m.total):0;
        const past=mocks.slice(i+1).filter(x=>x.total);
        const better=past.length?Math.round(100*past.filter(x=>x.score/x.total<m.score/m.total).length/past.length):null;
        return '<li><b>'+esc(m.title||(m.subjects||[]).join(', ')||'Mock')+'</b> — '+m.score+'/'+m.total+' ('+pct+'%)'
        +(m.at?' • '+new Date(m.at).toLocaleDateString():'')
        +(better!==null?' • better than '+better+'% of your own past mocks':'')+'</li>'}).join('')+'</ul>'
      +'<p class="mut small-t">Percentile is vs your own past mocks only — no fake all-India rank.</p>'
      +(last?'<div class="bar"><div style="width:'+(last.total?Math.round(100*last.score/last.total):0)+'%"></div></div><p class="mut small-t">Latest score bar</p>':'')
    : '<p class="mut">No mocks yet. Your series and progress appear here after the first test.</p>')
  +'</div></div>';
}
async function startMockGen(){
  const subs=[...document.querySelectorAll('#mockSubs input[type=checkbox]:checked')].map(x=>x.value).filter(v=>v&&v!=='on');
  const msg=$('mockMsg');
  if(!subs.length){msg.className='msg err';msg.textContent='Pick at least one subject.';return}
  const count=+$('mockCount').value,mins=+$('mockMins').value;
  msg.className='msg';msg.textContent='Generating '+count+' questions…';
  try{
    const d=await ai('mock-gen',{subjects:subs,count,context:ctx()});
    let qs=d.questions||[];
    if(!qs.length&&d.text){try{const o=JSON.parse(d.text.replace(/^```(?:json)?/i,'').replace(/```$/,''));qs=o.questions||o}catch(e){}}
    if(!qs.length)throw new Error('No questions returned. Try fewer questions or again in a moment.');
    qs=qs.map(q=>({q:q.q||q.question||'',options:q.options||q.o||[],answer:(q.answerIndex!=null?+q.answerIndex:(q.answer!=null?+q.answer:-1)),
      explanation:q.explanation||q.answerText||'',subject:q.subject||subs[0],topic:q.topic||q.subject||subs[0]}))
      .filter(q=>q.q&&q.options.length>=2);
    if(!qs.length)throw new Error('Questions returned in an unreadable format. Nothing faked — try again.');
    mock={subjects:subs,questions:qs,answers:{},marked:{},cur:0,mins,secondsLeft:mins*60,startedAt:Date.now()};
    mockInstructions();
  }catch(e){msg.className='msg err';msg.textContent=e.message}
}
function mockInstructions(){
  $('mockArea').innerHTML='<div class="card"><h3>Exam instructions</h3><ul class="pts">'
  +'<li><b>'+mock.questions.length+' questions</b> • <b>'+mock.mins+' minutes</b> • Subjects: '+esc(mock.subjects.join(', '))+'</li>'
  +'<li>Tap an option A–D, then <b>Save &amp; Next</b>.</li>'
  +'<li><b>Mark for Review</b> flags a question in the palette (yellow).</li>'
  +'<li>Palette: burgundy = answered, yellow = marked, white = not answered.</li>'
  +'<li>Timer auto-submits at 0. No negative marking unless your real exam has it — check your pattern.</li></ul>'
  +'<button class="btn magnetic" onclick="mockCountdown()">I understand — start</button> '
  +'<button class="btn ghost" onclick="vMock(document.getElementById(\'main\'));enhance(document.getElementById(\'main\'))">Cancel</button></div>';
}
function mockCountdown(){
  let n=3;
  const area=$('mockArea');
  const step=()=>{
    if(n===0){mockExam();return}
    area.innerHTML='<div class="card"><div id="count321">'+n+'</div><p style="text-align:center" class="mut">Get ready…</p></div>';
    n--;setTimeout(step,800);
  };
  step();
}
function mockExam(){
  clearInterval(mockTimer);
  mockTimer=setInterval(()=>{
    mock.secondsLeft--;
    const t=$('mockTimer');
    if(t)t.textContent=fmtTime(mock.secondsLeft);
    if(mock.secondsLeft<=0){clearInterval(mockTimer);submitMock(true)}
  },1000);
  renderMockQ();
}
const fmtTime=s=>{s=Math.max(0,s);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
function renderMockQ(){
  const i=mock.cur,q=mock.questions[i];
  $('mockArea').innerHTML='<div class="card">'
  +'<div class="row" style="align-items:center"><div><span class="tag">'+esc(q.subject)+'</span> <span class="tag light">Q '+(i+1)+' / '+mock.questions.length+'</span></div>'
  +'<div class="timer" id="mockTimer" style="text-align:right">'+fmtTime(mock.secondsLeft)+'</div></div>'
  +'<div class="palette">'+mock.questions.map((_,k)=>'<button class="'
    +(mock.marked[k]?'marked':(mock.answers[k]!=null?'answered':''))+(k===i?' cur':'')
    +'" onclick="mock.cur='+k+';renderMockQ()">'+(k+1)+'</button>').join('')+'</div>'
  +'<h3 style="color:var(--ink)">'+esc(q.q)+'</h3>'
  +'<div class="opts">'+q.options.map((o,j)=>'<button class="opt'+(mock.answers[i]===j?' sel':'')+'" onclick="mock.answers['+i+']='+j+';renderMockQ()"><span class="badge">'+'ABCD'[j]+'</span><span class="txt">'+esc(o)+'</span></button>').join('')+'</div>'
  +'<div class="row"><button class="btn ghost" onclick="mock.marked['+i+']=!mock.marked['+i+'];renderMockQ()">'+(mock.marked[i]?'Unmark':'Mark for Review')+'</button>'
  +(i>0?'<button class="btn ghost" onclick="mock.cur--;renderMockQ()">Previous</button>':'')
  +(i<mock.questions.length-1?'<button class="btn" onclick="mock.cur++;renderMockQ()">Save &amp; Next</button>':'')
  +'<button class="btn dark" onclick="confirmSubmitMock()">Submit test</button></div></div>';
  enhance($('mockArea'));
}
function confirmSubmitMock(){
  const answered=Object.keys(mock.answers).length;
  openHold('Submit test?','<ul class="pts"><li>Answered: <b>'+answered+' / '+mock.questions.length+'</b></li><li>Marked for review: <b>'+Object.values(mock.marked).filter(Boolean).length+'</b></li><li>Hold to submit. Cancel to keep writing.</li></ul>','HOLD TO SUBMIT',()=>submitMock(false));
}
async function submitMock(auto){
  clearInterval(mockTimer);
  const qs=mock.questions;
  let score=0;const topics=[];
  qs.forEach((q,i)=>{
    const correct=mock.answers[i]===q.answer;
    if(correct)score++;
    topics.push({topic:q.topic,subject:q.subject,correct});
  });
  const byTopic={};
  topics.forEach(t=>{byTopic[t.topic]=byTopic[t.topic]||{right:0,total:0};byTopic[t.topic].total++;if(t.correct)byTopic[t.topic].right++});
  let saveMsg='';
  try{
    await api('save-mock',{score,total:qs.length,subjects:mock.subjects,topics,title:mock.subjects.join(', ')+' mock'});
    if(typeof captureMistakes==='function')await captureMistakes(qs.map((q,i)=>mock.answers[i]===q.answer?null:{
      q:q.q,your:mock.answers[i]==null?'Not attempted':q.options[mock.answers[i]],
      correct:q.options[q.answer],explanation:q.explanation||('Correct option: '+'ABCD'[q.answer]),
      subject:q.subject,topic:q.topic,source:'mock'})).filter(Boolean);
    await markActive();
  }catch(e){saveMsg='Result shown but NOT saved: '+e.message}
  $('mockArea').innerHTML='<div class="card"><h3>Result'+(auto?' (time up — auto-submitted)':'')+'</h3>'
  +'<div class="big">'+score+' / '+qs.length+' ('+Math.round(100*score/qs.length)+'%)</div>'
  +(saveMsg?'<p class="msg err">'+esc(saveMsg)+'</p>':'<p class="mut">Saved to your mock series. Weak topics updated on Dashboard.</p>')
  +'<h4>Topic analysis</h4><ul class="pts">'
  +Object.entries(byTopic).map(([t,v])=>'<li><b>'+esc(t)+'</b> — '+v.right+'/'+v.total+(v.right<v.total?' — revise this':' — strong')+'</li>').join('')+'</ul>'
  +'<div class="row"><button class="btn" onclick="show(\'mistakes\')">Revise mistakes</button>'
  +'<button class="btn ghost" onclick="vMock(document.getElementById(\'main\'));enhance(document.getElementById(\'main\'))">Back to Mock home</button>'
  +'<button class="btn ghost" onclick="show(\'dash\')">Dashboard</button></div></div>'
  +'<div class="card"><h3>Detailed explanations</h3>'
  +qs.map((q,i)=>{
    const mine=mock.answers[i];const ok=mine===q.answer;
    return '<div class="qpaper" style="margin:10px 0"><b>Q'+(i+1)+'.</b> '+esc(q.q)
    +'<div class="opts">'+q.options.map((o,j)=>'<button class="opt '+(j===q.answer?'right':(j===mine?'wrong':''))+'" disabled><span class="badge">'+'ABCD'[j]+'</span><span class="txt">'+esc(o)+'</span></button>').join('')+'</div>'
    +'<p>'+(ok?'<span class="tag">Correct</span>':mine==null?'<span class="tag warn">Not attempted</span>':'<span class="tag warn">Wrong</span>')+' <span class="mut small-t">'+esc(q.subject)+' • '+esc(q.topic)+'</span></p>'
    +'<div class="ans"><b>Explanation</b>'+mdPoints(q.explanation||'Correct option: '+'ABCD'[q.answer])+'</div></div>';
  }).join('')+'</div>';
  mock=null;enhance($('mockArea'));window.scrollTo(0,0);
}

/* ---------- STUDY KIT ---------- */
const OFFICIAL_LINKS=[
['KTBS — Karnataka textbooks','https://ktbs.karnataka.gov.in/'],
['Karnataka PUC (Dept. of Pre-University Education)','https://pue.karnataka.gov.in/'],
['NCERT textbooks','https://ncert.nic.in/textbook.php'],
['VTU official','https://vtu.ac.in/'],
['VTU e-learning / notes portal','https://vtu.ac.in/en/e-learning/']];
let pomo={mins:25,left:25*60,timer:null,running:false};
function vKit(el){
  if(noSubjects(el))return;
  el.innerHTML='<h2>Study Kit</h2><div class="grid"><div>'
  +'<div class="card"><h3>One-shot pack</h3><ul class="pts"><li>Full chapter in points: concepts, formulas, PYQ traps, rapid revision.</li></ul>'
  +'<label>Subject</label><select id="packSub">'+subjectOptions()+'</select>'
  +'<label>Chapter / unit</label><input id="packChapter" placeholder="e.g. Thermodynamics / Unit 3">'
  +'<button class="btn" onclick="genPack()">Generate one-shot pack</button><div id="packOut"></div></div>'
  +'<div class="card"><h3>Formula sheet</h3>'
  +'<label>Subject</label><select id="formulaSub">'+subjectOptions()+'</select>'
  +'<button class="btn" onclick="genFormula()">Generate formula sheet</button><div id="formulaOut"></div></div>'
  +'<div class="card"><h3>Official textbooks</h3><ul class="pts"><li>Only official portals — no pirated links.</li></ul>'
  +OFFICIAL_LINKS.map(([t,u])=>'<a class="src" href="'+u+'" target="_blank" rel="noopener">'+t+'<small>'+u+'</small></a>').join('')+'</div>'
  +'</div><div>'
  +'<div class="card"><h3>SGPA calculator</h3><div id="sgpaRows"></div>'
  +'<div class="row"><button class="btn ghost small" onclick="addSgpaRow()">+ Add subject</button>'
  +'<button class="btn small" onclick="calcSgpa()">Calculate SGPA</button></div><p class="big" id="sgpaOut"></p>'
  +'<p class="mut small-t">SGPA = Σ(grade points × credits) / Σ credits.</p></div>'
  +'<div class="card"><h3>Percentage / CGPA converter</h3>'
  +'<label>CGPA (10-point)</label><input id="cgpaIn" type="number" step="0.01" placeholder="e.g. 8.5">'
  +'<button class="btn small" onclick="convCgpa()">CGPA → Percentage</button>'
  +'<label style="display:block;margin-top:14px">Percentage</label><input id="pctIn" type="number" step="0.1" placeholder="e.g. 80">'
  +'<button class="btn small" onclick="convPct()">Percentage → CGPA</button>'
  +'<p class="big" id="convOut"></p><p class="mut small-t">VTU approx: % = (CGPA − 0.75) × 10. Your university formula may differ — verify.</p></div>'
  +'<div class="card"><h3>Pomodoro timer</h3><div class="timer" id="pomoTime">'+fmtTime(pomo.left)+'</div>'
  +'<div class="row"><select id="pomoMins" onchange="pomoSet(+this.value)"><option value="25">25 min focus</option><option value="50">50 min focus</option><option value="5">5 min break</option><option value="15">15 min break</option></select></div>'
  +'<div class="row"><button class="btn" id="pomoBtn" onclick="pomoToggle()">Start</button>'
  +'<button class="btn ghost" onclick="pomoReset()">Reset</button></div>'
  +'<p class="mut small-t" id="pomoMsg">Focus, then break. Repeat.</p></div>'
  +'</div></div>';
  window._sgpaRows=[{gp:'',cr:''},{gp:'',cr:''},{gp:'',cr:''}];
  renderSgpaRows();
}
async function genPack(){
  const subject=$('packSub').value,chapter=$('packChapter').value.trim();
  try{
    const d=await aiOut('packOut',ai('pack',{subject,chapter,context:ctx()}),'Building one-shot pack…');
    $('packOut').innerHTML+='<div class="row" style="margin-top:12px"><button class="btn" onclick="printDoc(\''+esc(subject+(chapter?' — '+chapter:'')).replace(/'/g,"\\'")+' One-Shot Pack\',\'One-shot pack • SYLLABIXAI\',document.querySelector(\'#packOut .out\').innerHTML)">Download PDF</button></div>';
    return d;
  }catch(e){}
}
async function genFormula(){
  const subject=$('formulaSub').value;
  try{
    await aiOut('formulaOut',ai('formula',{subject,context:ctx()}),'Building formula sheet…');
    $('formulaOut').innerHTML+='<div class="row" style="margin-top:12px"><button class="btn" onclick="printDoc(\''+esc(subject).replace(/'/g,"\\'")+' — Formula Sheet\',\'Formula sheet • symbols as signs\',document.querySelector(\'#formulaOut .out\').innerHTML)">Download PDF</button></div>';
  }catch(e){}
}
function renderSgpaRows(){
  $('sgpaRows').innerHTML=window._sgpaRows.map((r,i)=>
    '<div class="row"><div><label>Grade points '+(i+1)+'</label><input type="number" step="0.5" value="'+esc(r.gp)+'" oninput="window._sgpaRows['+i+'].gp=this.value"></div>'
    +'<div><label>Credits</label><input type="number" step="0.5" value="'+esc(r.cr)+'" oninput="window._sgpaRows['+i+'].cr=this.value"></div></div>').join('');
}
function addSgpaRow(){window._sgpaRows.push({gp:'',cr:''});renderSgpaRows()}
function calcSgpa(){
  let num=0,den=0;
  window._sgpaRows.forEach(r=>{const gp=+r.gp,cr=+r.cr;if(gp&&cr){num+=gp*cr;den+=cr}});
  $('sgpaOut').textContent=den?(num/den).toFixed(2):'Add grade points + credits';
}
function convCgpa(){const v=+$('cgpaIn').value;$('convOut').textContent=v?((v-0.75)*10).toFixed(1)+'%':'—'}
function convPct(){const v=+$('pctIn').value;$('convOut').textContent=v?(v/10+0.75).toFixed(2)+' CGPA':'—'}
function pomoSet(mins){pomo.mins=mins;pomoReset()}
function pomoReset(){clearInterval(pomo.timer);pomo.running=false;pomo.left=pomo.mins*60;
  if($('pomoTime'))$('pomoTime').textContent=fmtTime(pomo.left);
  if($('pomoBtn'))$('pomoBtn').textContent='Start'}
function pomoToggle(){
  if(pomo.running){clearInterval(pomo.timer);pomo.running=false;$('pomoBtn').textContent='Resume';return}
  pomo.running=true;$('pomoBtn').textContent='Pause';
  pomo.timer=setInterval(()=>{
    pomo.left--;
    if($('pomoTime'))$('pomoTime').textContent=fmtTime(pomo.left);
    if(pomo.left<=0){clearInterval(pomo.timer);pomo.running=false;
      if($('pomoBtn'))$('pomoBtn').textContent='Start';
      if($('pomoMsg'))$('pomoMsg').textContent='Done! Take your break / start next focus round.';
      if(navigator.vibrate)navigator.vibrate([200,100,200]);
      toast('Pomodoro done!');markActive()}
  },1000);
}

/* ---------- PLAN ---------- */
function trackerData(){
  const saved=state().tracker||{};
  return subjects().map(s=>{
    const units=saved[s]&&saved[s].units&&saved[s].units.length?saved[s].units:
      [1,2,3,4,5].map(n=>({name:'Unit '+n,topics:[{t:'Unit '+n+' — add your topics below',done:false}]}));
    return{subject:s,units};
  });
}
function vPlan(el){
  if(noSubjects(el))return;
  const data=trackerData();
  el.innerHTML='<h2>Plan</h2>'
  +'<div class="card"><h3>Syllabus tracker</h3><ul class="pts">'
  +'<li>Tick topics as you finish — % and ticks are saved to your account.</li>'
  +'<li>Rename units / add topics to match your exact syllabus.</li></ul><div id="tracker">'
  +data.map((d,si)=>{
    const all=d.units.flatMap(u=>u.topics);const done=all.filter(t=>t.done).length;
    const pct=all.length?Math.round(100*done/all.length):0;
    return '<div class="note"><b>'+esc(d.subject)+'</b> <span class="tag light">'+pct+'% done</span>'
    +'<div class="bar"><div style="width:'+pct+'%"></div></div>'
    +d.units.map((u,ui)=>'<h4 style="color:var(--b);margin:12px 0 4px">'+esc(u.name)+'</h4>'
      +u.topics.map((t,ti)=>'<label class="tick'+(t.done?' done':'')+'"><input type="checkbox" '+(t.done?'checked':'')
        +' onchange="tickTopic('+si+','+ui+','+ti+',this.checked)"><span>'+esc(t.t)+'</span></label>').join('')
      +'<div class="row"><input id="topic-'+si+'-'+ui+'" placeholder="Add topic to '+esc(u.name)+'">'
      +'<button class="btn small ghost" onclick="addTopic('+si+','+ui+')">Add topic</button></div>').join('')
    +'</div>';
  }).join('')+'</div></div>'
  +'<div class="card"><h3>Planner — generate timetable</h3><ul class="pts">'
  +'<li>Built from your exam date, weak subjects, daily hours and tracker progress.</li></ul>'
  +'<div class="row"><button class="btn magnetic" onclick="genPlan(false)">Generate timetable</button>'
  +'<button class="btn ghost" onclick="genPlan(true)">I missed days — reschedule</button></div>'
  +'<div id="planOut">'+(state().timetable?'<div class="out">'+mdPoints(state().timetable)+'</div>':'')+'</div></div>';
  window._tracker=data;
}
async function persistTracker(){
  const obj={};window._tracker.forEach(d=>{obj[d.subject]={units:d.units}});
  await saveState('tracker',obj);
}
async function tickTopic(si,ui,ti,done){
  window._tracker[si].units[ui].topics[ti].done=done;
  await persistTracker();if(done)await markActive();
  vPlan($('main'));enhance($('main'));
}
async function addTopic(si,ui){
  const v=$('topic-'+si+'-'+ui).value.trim();if(!v)return;
  const topics=window._tracker[si].units[ui].topics;
  if(topics.length===1&&/add your topics/.test(topics[0].t))topics.length=0;
  topics.push({t:v,done:false});
  await persistTracker();vPlan($('main'));enhance($('main'));
}
async function genPlan(reschedule){
  const p=profile();
  const progress=trackerData().map(d=>{
    const all=d.units.flatMap(u=>u.topics);
    return d.subject+': '+(all.length?Math.round(100*all.filter(t=>t.done).length/all.length):0)+'%';
  }).join('; ');
  const context=ctx()+' | Daily hours: '+(p.dailyHours||3)+' | Tracker: '+progress
    +(reschedule?' | Student missed days — reschedule remaining topics realistically, no guilt plan':'');
  try{
    const d=await aiOut('planOut',ai('plan',{context}),reschedule?'Rescheduling your plan…':'Generating timetable…');
    if(d.text)await saveState('timetable',d.text);
  }catch(e){}
}

/* ---------- DOUBT ---------- */
let doubtImage=null;
function vDoubt(el){
  if(needLogin(el))return;
  el.innerHTML='<h2>Doubt Solver</h2><div class="card">'
  +'<ul class="pts"><li>Type it, speak it, or upload a photo of the question.</li>'
  +'<li>Detailed step-by-step answer, symbols as signs θ π Δ √ ∫.</li></ul>'
  +'<label>Your doubt</label><textarea id="doubtQ" rows="4" placeholder="e.g. Why does λ = h/(mv) matter for electrons?"></textarea>'
  +'<div class="row" style="align-items:center"><div>'+voiceBtn('doubtQ')+'</div>'
  +'<div><label>Photo of question (optional)</label><input id="doubtImg" type="file" accept="image/*" onchange="doubtImgPicked(this)"></div></div>'
  +'<div id="doubtImgPrev"></div>'
  +'<button class="btn magnetic" onclick="solveDoubt()">Solve step by step</button><div id="doubtOut"></div></div>';
  doubtImage=null;
}
async function doubtImgPicked(input){
  const f=input.files[0];if(!f)return;
  if(f.size>3.5*1024*1024){toast('Image over 3.5 MB — use a smaller photo.');input.value='';return}
  doubtImage={imageBase64:await fileB64(f),imageMime:f.type||'image/jpeg'};
  $('doubtImgPrev').innerHTML='<img alt="Doubt question" style="max-width:100%;max-height:280px;border-radius:12px" src="data:'+doubtImage.imageMime+';base64,'+doubtImage.imageBase64+'">';
}
async function solveDoubt(){
  const q=$('doubtQ').value.trim();
  if(!q&&!doubtImage){toast('Type a doubt or upload a photo first.');return}
  try{
    const payload={question:q||'Solve the question in the image step by step.',context:ctx()};
    if(doubtImage)Object.assign(payload,doubtImage);
    const d=await aiOut('doubtOut',ai('doubt',payload),'Solving step by step…');
    window._doubtAnswer=d.text||'';window._doubtQ=q;
    $('doubtOut').innerHTML+='<div class="row" style="margin-top:12px"><button class="btn" onclick="saveDoubtNote()">Save to notes</button></div>';
  }catch(e){}
}
async function saveDoubtNote(){
  try{
    await api('add-note',{subject:'Doubt',body:(window._doubtQ?('Q: '+window._doubtQ+'\n'):'')+(window._doubtAnswer||'')});
    toast('Saved to notes.');show('notes');
  }catch(e){toast(e.message)}
}

/* ---------- DRILL ---------- */
let drillHoldTimer=null,drillQuiz=null,drillScore=0,drillStreak=0;
function vDrill(el){
  const active=document.body.classList.contains('drill');
  el.innerHTML='<h2 id="drillTitle">ULTRA DRILL MODE</h2><div class="card">'
  +(active
    ? '<ul class="pts"><li><b>DRILL ACTIVE.</b> No distractions. Only revision.</li>'
      +'<li>Rapid quiz, quick points and tonight\'s plan — from your weak topics + notes.</li></ul>'
      +'<div class="row"><button class="btn magnetic" onclick="runDrill()">Rapid quiz + quick points</button>'
      +'<button class="btn ghost" onclick="exitDrill()">Exit DRILL</button></div>'
      +'<label style="display:block;margin-top:16px">Voice ask</label>'
      +'<div class="row"><input id="drillAsk" placeholder="Ask anything from your syllabus">'+voiceBtn('drillAsk')
      +'<button class="btn" onclick="drillAskAI()">Ask</button></div>'
      +'<div id="drillOut"></div>'
    : '<ul class="pts"><li><b>Hold 10 seconds.</b> Screen goes black + cream.</li>'
      +'<li>Rapid quiz, quick points, night plan — weak topics first.</li>'
      +'<li>Release early = nothing happens. That is the point.</li></ul>'
      +'<button id="drillBtn" class="magnetic">HOLD 10 SECONDS — ULTRA DRILL</button>'
      +'<div class="ringwrap"><svg width="130" height="130" viewBox="0 0 130 130" aria-hidden="true">'
      +'<circle cx="65" cy="65" r="56" fill="none" stroke="#E4E4E7" stroke-width="11"/>'
      +'<circle id="drillRing" cx="65" cy="65" r="56" fill="none" stroke="#0A0A0A" stroke-width="11" stroke-linecap="round" stroke-dasharray="352" stroke-dashoffset="352" transform="rotate(-90 65 65)"/>'
      +'<text id="drillPct" x="65" y="73" text-anchor="middle" font-size="24" font-weight="900" fill="#0A0A0A">0%</text></svg></div>'
      +'<div id="drillOut"></div>');
  if(!active)bindDrillHold();
}
function bindDrillHold(){
  const btn=$('drillBtn');if(!btn)return;
  let start=0;
  const setRing=p=>{
    const ring=$('drillRing'),pct=$('drillPct');
    if(ring)ring.style.strokeDashoffset=String(352*(1-p/100));
    if(pct)pct.textContent=Math.floor(p)+'%';
  };
  const begin=e=>{
    e.preventDefault();start=Date.now();btn.classList.add('holding');
    clearInterval(drillHoldTimer);
    drillHoldTimer=setInterval(()=>{
      const p=Math.min(100,(Date.now()-start)/100);
      setRing(p);
      if(p>0&&Math.floor(p)%25===0&&navigator.vibrate)navigator.vibrate(15);
      if(p>=100){
        clearInterval(drillHoldTimer);
        if(navigator.vibrate)navigator.vibrate([120,60,220]);
        activateDrill();
      }
    },40);
  };
  const end=()=>{
    clearInterval(drillHoldTimer);btn.classList.remove('holding');
    if(!document.body.classList.contains('drill'))setRing(0);
  };
  btn.addEventListener('pointerdown',begin);
  ['pointerup','pointerleave','pointercancel'].forEach(ev=>btn.addEventListener(ev,end));
}
function activateDrill(){
  document.body.classList.add('drill');
  const sweep=document.createElement('div');sweep.id='drillSweep';document.body.appendChild(sweep);
  setTimeout(()=>sweep.remove(),900);
  vDrill($('main'));enhance($('main'));
  const t=$('drillTitle');if(t)t.classList.add('slam');
  if(USER)runDrill();
  else $('drillOut').innerHTML='<div class="out"><h4>Login first for personal drill</h4><ul class="pts"><li>Weak topics first, formulas θ π Δ √, sleep is also revision.</li></ul><button class="btn" onclick="exitDrill();show(\'home\')">Login</button></div>';
}
function exitDrill(silent){
  document.body.classList.remove('drill');
  if(!silent&&TAB==='drill'){vDrill($('main'));enhance($('main'))}
}
async function runDrill(){
  const wt=weakTopics().map(([t])=>t);
  const noteTitles=(USER.notes||[]).slice(0,8).map(n=>n.subject+': '+String(n.body||'').slice(0,80));
  const context=ctx()+' | Weak topics: '+(wt.join(', ')||(profile().weak||[]).join(', ')||'none recorded')
    +' | Recent notes: '+noteTitles.join(' ; ');
  drillScore=0;drillStreak=0;
  try{
    const d=await aiOut('drillOut',ai('drill',{context}),'Loading DRILL…');
    if(d.questions&&d.questions.length){drillQuiz=d.questions;renderDrillQuiz(0)}
  }catch(e){}
}
function renderDrillQuiz(i){
  const out=$('drillOut');if(!out||!drillQuiz)return;
  if(i>=drillQuiz.length){
    out.innerHTML+='<div class="out pop"><h4>Drill score: '+drillScore+' / '+drillQuiz.length+'</h4>'
    +'<ul class="pts"><li>Best streak this round: '+drillStreak+'</li><li>Missed topics go to your next mock / plan.</li></ul></div>';
    markActive();return;
  }
  const q=drillQuiz[i];
  const opts=q.options||q.o||[];
  const box=document.createElement('div');
  box.className='out drill-card';box.id='drillQuizBox';
  box.innerHTML='<p><span class="tag">Rapid '+(i+1)+' / '+drillQuiz.length+'</span> '
  +'<span class="tag light" id="drillScoreTag">Score '+drillScore+'</span> '
  +'<span class="tag light" id="drillStreakTag">Streak '+drillStreak+'</span></p>'
  +'<h4>'+esc(q.q||q.question||'')+'</h4>'
  +'<div class="opts">'+opts.map((o,j)=>'<button class="opt" onclick="answerDrill(this,'+i+','+j+')"><span class="badge">'+'ABCD'[j]+'</span><span class="txt">'+esc(o)+'</span></button>').join('')+'</div>'
  +'<div id="drillExplain"></div>';
  const old=$('drillQuizBox');if(old)old.remove();
  out.appendChild(box);enhance(box);
}
function answerDrill(btn,i,j){
  const q=drillQuiz[i];
  const correct=(q.answerIndex!=null?+q.answerIndex:(q.answer!=null?+q.answer:-1));
  document.querySelectorAll('#drillQuizBox .opt').forEach((b,k)=>{
    b.disabled=true;
    if(k===correct)b.classList.add('right');else if(k===j)b.classList.add('wrong');
  });
  if(j===correct){drillScore++;drillStreak++}else{drillStreak=0;
    if(typeof captureMistakes==='function')captureMistakes([{q:q.q||q.question||'',your:opts[j],correct:opts[correct],
      explanation:q.explanation||('Correct option: '+'ABCD'[correct]),
      subject:q.subject||(subjects()[0]||'General'),topic:q.topic||'',source:'drill'}]);}
  const st=$('drillScoreTag');if(st){st.textContent='Score '+drillScore;st.classList.remove('pop');void st.offsetWidth;st.classList.add('pop')}
  const sk=$('drillStreakTag');if(sk)sk.textContent='Streak '+drillStreak;
  $('drillExplain').innerHTML='<div class="out">'+mdPoints(q.explanation||(j===correct?'Correct.':'Correct option: '+'ABCD'[correct]))
  +'<div class="row" style="margin-top:10px"><button class="btn" onclick="renderDrillQuiz('+(i+1)+')">Next rapid question</button></div></div>';
}
async function drillAskAI(){
  const q=$('drillAsk').value.trim();if(!q){toast('Ask something first.');return}
  try{await aiOut('drillOut',ai('ask-notes',{question:q,mode:'simple',context:ctx()}),'DRILL answer…')}catch(e){}
}

/* ---------- PROFILE ---------- */
function vProfile(el){
  if(needLogin(el))return;
  const p=profile(),st=state(),subs=subjects();
  const invite='Join me on SYLLABIXAI — one syllabus, one plan, no last-night panic. Class 10/12, JEE, NEET, KCET, VTU. Use my referral code: '+(USER.refCode||'(loading)')+' at '+location.origin;
  el.innerHTML='<h2>Profile</h2><div class="grid"><div>'
  +'<div class="card"><h3>Photo &amp; name</h3>'
  +'<div class="row" style="align-items:center"><div style="flex:0 1 auto">'
  +(p.photo?'<img class="avatar" alt="Profile photo" src="'+p.photo+'">':'<div class="avatar" style="display:flex;align-items:center;justify-content:center;font-weight:900;color:var(--b);font-size:30px">'+esc((p.name||USER.email||'?').slice(0,1).toUpperCase())+'</div>')
  +'</div><div><label>Profile photo (small image)</label><input id="pfPhoto" type="file" accept="image/*" onchange="photoPicked(this)">'
  +'<p class="mut small-t">Stored small in your profile. Big photos are shrunk on your device first.</p></div></div>'
  +'<label>Name</label><input id="pfName" value="'+esc(p.name||'')+'">'
  +'<button class="btn" onclick="saveName()">Save name</button></div>'
  +'<div class="card"><h3>Change email</h3><p class="mut">Current: <b>'+esc(USER.email)+'</b></p>'
  +'<label>New email</label><input id="pfNewEmail" type="email" placeholder="new@example.com">'
  +'<label>Current password (to confirm it is you)</label><input id="pfPw" type="password">'
  +'<button class="btn" onclick="changeEmail()">Change email</button><p class="msg" id="emailMsg"></p></div>'
  +'<div class="card"><h3>Class / track</h3><ul class="pts">'
  +'<li>Track, board, branch, semester, cycle, goals — edit in onboarding.</li>'
  +'<li>Changing class changes your syllabus everywhere.</li></ul>'
  +'<button class="btn ghost" onclick="show(\'home\')">Edit onboarding</button>'
  +'<h4>Syllabus preview</h4>'+(subs.length?subs.map(s=>'<span class="tag light">'+esc(s)+'</span>').join(''):'<p class="mut">No subjects yet — pick cycle / finish onboarding.</p>')
  +'<label style="display:block;margin-top:14px">Add your own subject</label>'
  +'<div class="row"><input id="customSub" placeholder="e.g. Additional Mathematics"><button class="btn" onclick="addCustomSubject()">Add subject</button></div>'
  +((p.customSubjects||[]).length?'<p class="mut small-t">Your added subjects: '+esc(p.customSubjects.join(', '))+'</p>':'')
  +'</div></div><div>'
  +'<div class="card"><h3>Invite friends</h3><ul class="pts">'
  +'<li>Your referral code: <b>'+esc(USER.refCode||'—')+'</b></li>'
  +'<li>Friends joined with your code: <b>'+(USER.referrals||0)+'</b></li></ul>'
  +'<label>Invite text</label><textarea id="inviteText" rows="3" readonly>'+esc(invite)+'</textarea>'
  +'<button class="btn" onclick="copyInvite()">Copy invite text</button></div>'
  +'<div class="card"><h3>Reminders &amp; streak</h3>'
  +'<label class="switch"><input type="checkbox" id="pfReminder" '+(p.reminder?'checked':'')+' onchange="saveReminder(this.checked)"> Daily study reminder</label>'
  +'<p class="mut small-t">Reminder delivery (push/email) is pending setup — your preference is saved honestly, no fake notifications.</p>'
  +'<label class="switch"><input type="checkbox" id="pfFreeze" '+(st.streakFreeze?'checked':'')+' onchange="saveFreeze(this.checked)"> Streak freeze (protects one missed day)</label>'
  +'<p class="mut small-t">Current streak: '+streakInfo().streak+' days.</p></div>'
  +'<div class="card"><h3>Account</h3><ul class="pts">'
  +'<li>Logout and delete are <b>two-step</b>: long-press, then hold to confirm.</li>'
  +'<li>After logout, login asks for your email again.</li></ul>'
  +'<button class="btn" id="logoutBtn" style="width:100%">Long-press: Logout</button>'
  +'<button class="btn dark" id="deleteBtn" style="width:100%;margin-top:10px">Long-press: Delete account</button></div>'
  +'</div></div>';
  longPress($('logoutBtn'),700,()=>{
    openHold('Confirm logout?','<ul class="pts"><li>Step 2 of 2.</li><li>You will need your email + password to login again.</li></ul>','HOLD TO LOGOUT',async()=>{
      try{await api('logout',{})}catch(e){}
      USER=null;deck=[];cacheUserSnapshot();toast('Logged out. Enter your email to login again.');show('home');
    });
  });
  longPress($('deleteBtn'),700,()=>{
    openHold('Delete account permanently?','<ul class="pts"><li>Step 2 of 2.</li><li>Notes, files, papers, mocks and progress are permanently deleted.</li><li>This cannot be undone.</li></ul>','HOLD TO DELETE ACCOUNT',async()=>{
      try{await api('delete-account',{});USER=null;deck=[];cacheUserSnapshot();toast('Account deleted.');show('home')}
      catch(e){toast('Not deleted: '+e.message)}
    });
  });
}
async function photoPicked(input){
  const f=input.files[0];if(!f)return;
  try{
    const dataUrl=await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(f)});
    const img=new Image();
    await new Promise((res,rej)=>{img.onload=res;img.onerror=rej;img.src=dataUrl});
    const size=160;const canvas=document.createElement('canvas');canvas.width=size;canvas.height=size;
    const c=canvas.getContext('2d');
    const side=Math.min(img.width,img.height);
    c.drawImage(img,(img.width-side)/2,(img.height-side)/2,side,side,0,0,size,size);
    const small=canvas.toDataURL('image/jpeg',0.82);
    await api('save-profile',{profile:Object.assign({},profile(),{photo:small})});
    toast('Photo saved.');vProfile($('main'));enhance($('main'));renderNav();
  }catch(e){toast('Photo not saved: '+e.message)}
}
async function saveName(){
  try{await api('save-profile',{profile:Object.assign({},profile(),{name:$('pfName').value.trim()})});toast('Name saved.');renderNav()}
  catch(e){toast(e.message)}
}
async function changeEmail(){
  const msg=$('emailMsg');msg.className='msg';msg.textContent='Working…';
  try{
    await api('change-email',{newEmail:$('pfNewEmail').value.trim(),password:$('pfPw').value});
    msg.className='msg ok';msg.textContent='Email changed. Use the new email next login.';
    toast('Email changed.');vProfile($('main'));enhance($('main'));
  }catch(e){msg.className='msg err';msg.textContent='Not changed: '+e.message}
}
async function addCustomSubject(){
  const v=$('customSub').value.trim();if(!v)return;
  const list=(profile().customSubjects||[]).slice();
  if(!list.includes(v))list.push(v);
  try{await api('save-profile',{profile:Object.assign({},profile(),{customSubjects:list})});toast('Subject added.');vProfile($('main'));enhance($('main'))}
  catch(e){toast(e.message)}
}
async function copyInvite(){
  try{await navigator.clipboard.writeText($('inviteText').value);toast('Invite text copied.')}
  catch(e){$('inviteText').select();toast('Select + copy the invite text.')}
}
async function saveReminder(on){
  try{await api('save-profile',{profile:Object.assign({},profile(),{reminder:on})});toast('Reminder preference saved.')}
  catch(e){toast(e.message)}
}
async function saveFreeze(on){
  const ok=await saveState('streakFreeze',on);
  if(ok)toast(on?'Streak freeze ON.':'Streak freeze OFF.');
}

/* ---------- ABOUT US ---------- */
function vAbout(el){
  el.innerHTML='<h2>About Us</h2>'
  +'<div class="card geo-hero"><div class="geo-row"><span class="geo-circle orange"></span><span class="geo-dot blue"></span><span class="geo-x">×</span><span class="geo-dot green"></span></div>'
  +'<h1 style="font-size:clamp(32px,7vw,52px)">one syllabus.<br>one plan.<br><span class="hero-under">no panic.</span></h1>'
  +'<p class="hero-lead">SYLLABIXAI is a free study platform built for students who are tired of searching everywhere the night before an exam. Everything here starts from <b>your</b> syllabus — nothing generic, nothing random.</p></div>'
  +'<div class="card"><h3>Our mission</h3><ul class="pts">'
  +'<li>Help <b>Class 10 &amp; 12 (any board), JEE, NEET, KCET and VTU engineering</b> students revise faster and score better.</li>'
  +'<li>One place for papers, PYQ, notes, mocks and last-night revision — instead of 10 apps and random PDFs.</li>'
  +'<li>Make quality study help free and simple, on any phone.</li></ul></div>'
  +'<div class="card"><h3>What you get</h3><ul class="pts">'
  +'<li><b>SYLLBOT:</b> your study chatbot — answers from your notes first, outside notes clearly labeled.</li>'
  +'<li><b>Papers + answers:</b> fetch exact paper sources, or generate a model paper — Download PDF and Download with Answers, always.</li>'
  +'<li><b>PYQ analysis:</b> repeated questions, unit weightage and expected topics (labeled as predictions).</li>'
  +'<li><b>Notes AI:</b> upload PDF, photos and documents; ask questions, make flashcards and MCQs from your own notes.</li>'
  +'<li><b>Mock tests:</b> real exam interface — timer, palette, mark for review, topic-wise analysis.</li>'
  +'<li><b>ULTRA DRILL MODE:</b> hold 10 seconds before the exam for rapid-fire revision.</li>'
  +'<li><b>Study Kit + Plan:</b> one-shot packs, formula sheets, SGPA tools, syllabus tracker and planner.</li></ul></div>'
  +'<div class="card"><h3>How it works</h3><ol class="pts">'
  +'<li><b>Login</b> with Google, email OTP, or email + password.</li>'
  +'<li><b>Tell your syllabus</b> — class/board, or VTU branch, semester and P/C cycle.</li>'
  +'<li><b>Study your way</b> — dashboard plan, papers, PYQ, notes AI, mocks.</li>'
  +'<li><b>Night before?</b> Hold the Drill button for 10 seconds and revise fast.</li></ol>'
  +'<button class="btn magnetic" onclick="show(\'home\')">Start studying</button></div>'
  +'<div class="card"><h3>Our values — honest, always</h3><ul class="pts">'
  +'<li><b>Syllabus-only:</b> no generic subjects before you tell us your class, branch, semester and cycle.</li>'
  +'<li><b>Detailed answers:</b> full explanations sized to the marks — never one-line answers.</li>'
  +'<li><b>Symbols as signs:</b> θ π Δ √ ∫ — written properly, like your exam paper.</li>'
  +'<li><b>Sources shown:</b> paper sources, note sources and predictions are labeled — generated content is never passed off as official.</li>'
  +'<li><b>Your data is yours:</b> notes and files are private to your account; delete everything anytime in Profile.</li>'
  +'<li><b>No fake promises:</b> AI can make mistakes — we say so, and you should verify important answers with your textbook or teacher.</li></ul></div>'
  +'<div class="card"><h3>Contact us</h3><ul class="pts">'
  +'<li>Questions, feedback or a bug to report? Email us:</li>'
  +'<li><a href="mailto:tonyxmusexpersonal@gmail.com" style="color:var(--b);font-weight:900">tonyxmusexpersonal@gmail.com</a></li>'
  +'<li>Students: mention your class / track and the section where you got stuck — it helps us fix faster.</li></ul>'
  +'<a class="btn magnetic" style="text-decoration:none;display:inline-block" href="mailto:tonyxmusexpersonal@gmail.com?subject=SYLLABIXAI%20feedback">Email SYLLABIXAI</a></div>';
}

/* ---------- ADMIN ---------- */
function vAdmin(el){
  el.innerHTML='<h2>Admin</h2><div id="adminBody"><div class="card"><p class="mut">Loading admin stats…</p></div></div>';
  loadAdmin();
}
async function loadAdmin(){
  const body=$('adminBody');if(!body)return;
  let stats=null,settings=null,err='';
  try{stats=await api('admin-stats',{})}catch(e){err=e.message}
  try{settings=await api('get-settings',{})}catch(e){if(!err)err=e.message}
  const s=(stats&&(stats.stats||stats))||{};
  const toggles=(settings&&(settings.settings||settings.toggles))||{};
  const checklist=[
    ['Custom domain','Pending — running on free Vercel subdomain'],
    ['Google login + Email OTP','Live once keys are added in Vercel env (see Admin checklist); email + password always live'],
    ['Analytics','Pending — not installed yet'],
    ['AI key (GEMINI_API_KEY)','Check health on Home — AI routes need it in Vercel'],
    ['Reminder delivery (push/email)','Pending — preference saved only']];
  body.innerHTML=
  (err?'<div class="card"><h3>Admin data unavailable</h3><ul class="pts"><li>'+esc(err)+'</li><li>Counts below show only what the server returned — nothing invented.</li></ul></div>':'')
  +'<div class="grid2">'
  +[['Users',s.users],['Notes',s.notes],['Files',s.files],['Mocks taken',s.mocks],['Papers saved',s.papers],['Referrals',s.referrals]]
    .map(([t,v])=>'<div class="card"><h3>'+t+'</h3><div class="big">'+(v==null?'—':esc(v))+'</div></div>').join('')
  +'</div>'
  +'<div class="card"><h3>Feature toggles</h3>'
  +(Object.keys(toggles).length
    ? Object.entries(toggles).map(([k,v])=>'<div class="kv"><span><b>'+esc(k)+'</b></span>'
      +'<label class="switch"><input type="checkbox" '+(v?'checked':'')+' onchange="setToggleUI(\''+esc(k)+'\',this.checked,this)"> '+(v?'ON':'OFF')+'</label></div>').join('')
    : '<p class="mut">No toggles returned by server yet.</p>')
  +'</div>'
  +'<div class="card"><h3>Launch checklist</h3><ul class="pts">'
  +checklist.map(([t,d])=>'<li><b>'+t+':</b> '+d+'</li>').join('')+'</ul></div>';
  enhance(body);
}
async function setToggleUI(key,value,box){
  try{await api('set-toggle',{key,value});toast(key+' → '+(value?'ON':'OFF'));loadAdmin()}
  catch(e){box.checked=!value;toast('Toggle not saved: '+e.message)}
}

/* ---------- LEGAL ---------- */
const LEGAL_PAGES={
privacy:['Privacy Policy',['Your notes, files, papers, mocks and profile are private to your account.','We store account data to run SYLLABIXAI features you use: dashboard, papers, notes AI, mocks, planner, drill.','Uploaded files are stored in private storage linked to your account, max 3.5 MB per file.','AI features send your question / note text / image to the AI provider only to generate your answer.','We do not sell your personal data.','Delete your account anytime in Profile (two-step) — your data is permanently deleted.','Analytics: we may use Google Analytics (GA4) for anonymous visit statistics (pages viewed, device type) with IP anonymization and no ad personalization. No notes, questions, email or personal data are sent to Analytics.']],
terms:['Terms of Use',['SYLLABIXAI is a study-help tool for Class 10/12, JEE, NEET, KCET and VTU students.','AI answers, model papers and PYQ expected topics can contain mistakes. Expected topics are predictions, not guarantees.','Always verify important answers with your textbook, teacher or official syllabus.','Fetched paper sources link to third-party sites; their content belongs to them.','Do not upload content you do not have the right to use.','Do not misuse the service (spam, scraping, attacking the backend). Accounts may be removed for misuse.','Features marked coming soon / pending are not live yet.']],
refund:['Refund Policy',['SYLLABIXAI is free — no payment is taken on this site, so there is nothing to refund.','If paid plans ever launch, pricing and the refund process will be published here before any charge.']],
support:['Support',['Contact: tonyxmusexpersonal@gmail.com — questions, feedback and bug reports welcome.','Login trouble: check email spelling, then password (min 6 characters).','Upload rejected: file must be under 3.5 MB. Compress or split, then retry.','AI error shown on screen is the real error — wait a moment and retry. Nothing is faked.','Wrong subjects: fix track / branch / semester / cycle in Home onboarding, or add your own subject in Profile.','Login routes: Continue with Google, email OTP code, or email + password. If Google/OTP says setup pending, keys are not added yet — email + password still works.']]};
function vLegal(el){
  const keys=Object.keys(LEGAL_PAGES);
  if(!LEGAL_PAGES[LEGAL])LEGAL='privacy';
  const [title,points]=LEGAL_PAGES[LEGAL];
  el.innerHTML='<h2>Legal</h2>'
  +'<div class="checks">'+keys.map(k=>'<label><input type="radio" name="legal" '+(k===LEGAL?'checked':'')
    +' onchange="show(\'legal\',\''+k+'\')"> '+LEGAL_PAGES[k][0]+'</label>').join('')+'</div>'
  +'<div class="card"><h3>'+title+'</h3><ul class="pts">'
  +points.map(p=>'<li>'+esc(p)+'</li>').join('')+'</ul>'
  +'<p class="mut small-t">Last updated: December 2026. Plain-language summary for students.</p></div>';
}

/* ---------- Animation enhance: ripple + magnetic venom (desktop), graceful touch ---------- */
const REDUCED=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const FINE=window.matchMedia&&window.matchMedia('(pointer: fine)').matches;
function enhance(root){
  if(!root||REDUCED)return;
  root.querySelectorAll('.btn,nav button,.opt,.palette button').forEach(b=>{
    if(b._rip)return;b._rip=true;
    b.addEventListener('pointerdown',e=>{
      const r=b.getBoundingClientRect();const d=Math.max(r.width,r.height);
      const s=document.createElement('span');s.className='ripple';
      s.style.width=s.style.height=d+'px';
      s.style.left=((e.clientX-r.left)-d/2)+'px';s.style.top=((e.clientY-r.top)-d/2)+'px';
      b.appendChild(s);setTimeout(()=>s.remove(),600);
      b.classList.remove('squash');void b.offsetWidth;b.classList.add('squash');
    });
  });
  if(!FINE)return;
  root.querySelectorAll('.magnetic,#drillBtn,.hero .chip').forEach(b=>{
    if(b._mag)return;b._mag=true;
    b.addEventListener('pointermove',e=>{
      const r=b.getBoundingClientRect();
      const x=(e.clientX-r.left)/r.width-.5, y=(e.clientY-r.top)/r.height-.5;
      b.style.setProperty('--mx',((x+.5)*100)+'%');
      b.style.setProperty('--my',((y+.5)*100)+'%');
      b.style.transform='translate('+(x*14)+'px,'+(y*10)+'px) scale('+(1.04+Math.abs(x)*.05)+','+(1.04+Math.abs(y)*.03)+')';
      b.classList.add('venom');
    });
    b.addEventListener('pointerleave',()=>{b.style.transform='';b.classList.remove('venom')});
  });
}

/* ---------- Init ---------- */
(async function init(){
  // Instant paint: cached snapshot (or Home) shows immediately; the server
  // check runs in background instead of leaving a blank screen.
  USER=cachedUserSnapshot();
  renderNav();enhance(document.body);
  const _q0=new URLSearchParams(location.search);
  if(!_q0.get('auth'))show(USER&&profile().track?'dash':'home');
  try{const d=await api('me');USER=d.user||null;cacheUserSnapshot()}catch(e){USER=null;cacheUserSnapshot()}
  const _q=new URLSearchParams(location.search);const _auth=_q.get('auth');
  const _tab=_q.get('tab');
  if(_auth==='google-ok'&&USER){
    const needOnb=_q.get('onboarding')==='1'||!profile().track;
    show(needOnb?'home':'dash');
    toast(needOnb?'Google login done. Finish onboarding below.':'Logged in with Google.');
    history.replaceState(null,'',location.pathname);
  }else if(_auth){
    show('home');
    const reasons={'google-denied':'Google login was cancelled. Tap Continue with Google again, or use email login.',
      'state':'Google login expired before finishing. Tap Continue with Google and complete it in one go.',
      'google-token':'Google could not verify the login. Try Continue with Google again.',
      'google-email':'Google did not share a verified email. Use email + password login instead.',
      'database':'Login database is busy. Please try again in a minute.',
      'google-failed':'Google login failed. Try again, or use email + password login.'};
    const m=_auth==='google-pending'?'Google login setup pending — keys not added yet. Use email login.':(reasons[_q.get('reason')]||'Google login did not complete. Try again or use email login.');
    toast(m);
    const lm=document.getElementById('loginMsg');if(lm){lm.className='msg err';lm.textContent=m}
    history.replaceState(null,'',location.pathname);
  }else show(_tab&&['syllbot','drill','dash','notes','mock','papers','about'].includes(_tab)?_tab:(USER?(profile().track?'dash':'home'):'home'));
  if('serviceWorker' in navigator){
    // Force-update: check for a new SW on every load and reload once when it
    // takes control, so nobody stays trapped on stale cached login code.
    let swReloaded=false;
    const hadController=!!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange',()=>{
      if(!hadController||swReloaded||sessionStorage.getItem('sx-sw-reloaded'))return;
      swReloaded=true;sessionStorage.setItem('sx-sw-reloaded','1');location.reload();
    });
    navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'})
      .then(reg=>{reg.update().catch(()=>{})})
      .catch(()=>{});
  }
})();
