'use strict';
/* ---------- SYLLBOT chatbot ---------- */
function syllbotIcon(size){
  const s=size||26;
  return '<svg width="'+s+'" height="'+s+'" viewBox="0 0 48 48" fill="none" aria-hidden="true">'
  +'<line x1="24" y1="4" x2="24" y2="12" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/>'
  +'<circle cx="24" cy="4" r="3.4" fill="currentColor"/>'
  +'<rect x="7" y="12" width="34" height="27" rx="9" fill="currentColor"/>'
  +'<circle cx="17.5" cy="24" r="3.6" fill="#FFFFFF"/><circle cx="30.5" cy="24" r="3.6" fill="#FFFFFF"/>'
  +'<path d="M17 32.5c2.2 2 4.6 3 7 3s4.8-1 7-3" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" fill="none"/>'
  +'<rect x="3" y="21" width="4" height="9" rx="2" fill="currentColor"/><rect x="41" y="21" width="4" height="9" rx="2" fill="currentColor"/>'
  +'</svg>';
}
let BOT_MODE='chat';
const BOT_CHIPS=[['chat','Ask anything'],['simple','Explain simply'],['5-mark','5-mark answer'],['quiz','Quiz me'],['formula','Formula'],['plan','Study plan'],['notes','From my notes'],['photo','Photo doubt']];
function botSourceTag(text){
  const first=String(text||'').split(/\r?\n/).map(x=>x.trim()).find(Boolean)||'';
  const m=first.match(/^Source:\s*(.+)$/i);
  if(!m)return{tag:'',rest:String(text||'')};
  const label=m[1].trim();
  const fromNotes=/from your notes/i.test(label);
  const outside=/outside your notes/i.test(label);
  const cls=fromNotes&&!outside?'notes':'outside';
  const shown=fromNotes&&outside?label:(fromNotes?label:'Outside your notes');
  const rest=String(text).split(/\r?\n/).slice(String(text).split(/\r?\n/).findIndex(x=>x.trim()===first)+1).join('\n');
  return{tag:'<span class="src-tag '+cls+'">'+esc(shown)+'</span>',rest};
}
function botThreadHtml(){
  const msgs=(USER&&USER.syllbot)||[];
  if(!msgs.length){
    return '<div class="msg-a"><span class="src-tag notes">SYLLBOT</span>'
    +'<ul class="pts"><li>Hi'+(profile().name?', <b>'+esc(profile().name)+'</b>':'')+' — ask me anything from your syllabus.</li>'
    +'<li>I answer <b>from your notes</b> first and label the source file.</li>'
    +'<li>If it is not in your notes, I answer from general knowledge and label it <b>Outside your notes</b>.</li>'
    +'<li>Try a chip below: Explain simply, 5-mark answer, Quiz me, Formula, Study plan.</li></ul></div>';
  }
  return msgs.map((m,i)=>{
    const s=botSourceTag(m.a);
    const last=i===msgs.length-1;
    return '<div class="msg-q">'+esc(m.q)+'</div>'
      +'<div class="msg-a">'+s.tag+mdPoints(s.rest)
      +'<div class="row" style="margin-top:10px"><button type="button" class="btn ghost small" onclick="saveBotNote('+i+')">Save to notes</button>'
      +'<button type="button" class="btn ghost small" onclick="copyBotAnswer('+i+')">Copy answer</button></div>'
      +(last?'<div class="bot-followups" aria-label="Follow up">'
        +[['simple','Explain simpler'],['5-mark','5-mark version'],['quiz','Quiz me on this'],['chat','Give an example']]
          .map(([mode,label])=>'<button type="button" class="chip-btn" onclick="botFollowup(\''+mode+'\',\''+label+'\')">'+label+'</button>').join('')
        +'</div>':'')
      +'</div>';
  }).join('');
}
function vSyllbot(el){
  if(needLogin(el))return;
  el.innerHTML='<h2>SYLLBOT</h2>'
  +'<div class="card"><div class="bot-head"><div class="bot-face" style="color:var(--c)">'+syllbotIcon(44)+'</div>'
  +'<div><h3 style="margin:0">Your study chatbot</h3><ul class="pts" style="margin:4px 0 0">'
  +'<li>Answers from <b>your notes</b> — source labeled.</li>'
  +'<li>Also answers <b>outside your notes</b> — clearly labeled.</li>'
  +'<li>Detailed points, symbols as signs: θ π Δ √ ∫.</li></ul></div></div>'
  +'<div class="checks" id="botChips" style="margin-top:16px">'
  +BOT_CHIPS.map(([id,t])=>'<button type="button" class="chip-btn'+(BOT_MODE===id?' on':'')+'" onclick="botMode(\''+id+'\',this)">'+t+'</button>').join('')
  +(((typeof weakTopics==='function'&&weakTopics()[0])||(profile().weak||[])[0])
    ?'<button type="button" class="chip-btn" onclick="botWeakHelp()">Weak topic help</button>':'')
  +'</div>'
  +'<div class="chat" id="botThread">'+botThreadHtml()+'</div>'
  +'<div class="chat-input"><textarea id="botQ" rows="2" placeholder="Ask SYLLBOT… e.g. Explain Newton second law" '
  +'onkeydown="if(event.key===\'Enter\'&&!event.shiftKey){event.preventDefault();sendSyllbot()}"></textarea>'
  +'<button class="btn magnetic" id="botSend" onclick="sendSyllbot()">Send</button></div>'
  +'<div id="botImgPrev"></div>'
  +'<div class="row" style="margin-top:10px;align-items:center">'
  +'<label class="btn ghost small" for="botImg" style="cursor:pointer">Attach photo</label>'
  +'<input id="botImg" type="file" accept="image/*" capture="environment" style="display:none" onchange="botImgPicked(this)">'
  +voiceBtn('botQ')
  +'<button type="button" class="btn ghost small" onclick="clearSyllbot()">Clear chat</button>'
  +'<span class="mut small-t">Chat is saved to your account. AI can make mistakes — verify important answers.</span></div>'
  +'</div>';
  const th=$('botThread');if(th)th.lastElementChild&&th.lastElementChild.scrollIntoView&&th.lastElementChild.scrollIntoView({block:'nearest'});
}
function botMode(id,btn){
  BOT_MODE=id;
  document.querySelectorAll('#botChips .chip-btn').forEach(b=>b.classList.remove('on'));
  if(btn){btn.classList.add('on');btn.classList.remove('squash');void btn.offsetWidth;btn.classList.add('squash')}
  const ph={chat:'Ask SYLLBOT anything…',simple:'Topic to explain simply…','5-mark':'Question for a 5-mark answer…',
    quiz:'Topic for quiz — e.g. Quiz me on Thermodynamics',formula:'Formula topic — e.g. Rotational motion formulas',
    plan:'Study plan — e.g. Plan for my exam in 10 days',notes:'Ask from my notes only…',photo:'Attach a photo below, then tap Send…'}[id];
  if(id==='photo'){const f=$('botImg');if(f)f.click()}
  const q=$('botQ');if(q){q.placeholder=ph;q.focus()}
}
async function sendSyllbot(){
  const qEl=$('botQ');let q=qEl.value.trim();
  const hasImg=typeof botImage!=='undefined'&&botImage;
  if(!q&&hasImg)q='Solve the question in this photo step by step with detailed explanation.';
  if(!q){toast('Type a question or attach a photo first.');return}
  const btn=$('botSend');btn.disabled=true;btn.textContent='Thinking…';
  const th=$('botThread');
  th.insertAdjacentHTML('beforeend','<div class="msg-q">'+esc(q)+'</div>'
    +'<div class="msg-a" id="botTyping"><span class="typing"><i></i><i></i><i></i></span> '
    +'<span class="mut" id="botTypingTxt">SYLLBOT is checking your notes…</span></div>');
  const _stages=['Checking your notes…','Thinking in detailed points…','Writing with symbols as signs…'];let _si=0;
  const _stageTimer=setInterval(()=>{const e=$('botTypingTxt');if(!e){clearInterval(_stageTimer);return}_si=(_si+1)%_stages.length;e.textContent=_stages[_si]},1400);
  const _bt=$('botTyping');if(_bt&&_bt.scrollIntoView)_bt.scrollIntoView({block:'nearest'});
  qEl.value='';
  try{
    const payload={question:q,mode:BOT_MODE,context:ctx()+(hasImg?' | Student attached a photo of the question — read it (OCR) and solve step by step. Start answer with: Source: Photo question':''),history:(USER.syllbot||[]).slice(-20)};
    if(hasImg)Object.assign(payload,botImage);
    await ai('syllbot',payload);
    if(hasImg)clearBotImage();
    th.innerHTML=botThreadHtml();
    th.lastElementChild&&th.lastElementChild.scrollIntoView&&th.lastElementChild.scrollIntoView({block:'nearest'});
    markActive();
  }catch(e){
    const t=$('botTyping');
    if(t)t.innerHTML='<span class="src-tag outside">Could not answer</span><ul class="pts"><li>'+esc(e.message)+'</li><li>Nothing was saved or faked. Try again in a moment.</li></ul>';
  }finally{clearInterval(_stageTimer);btn.disabled=false;btn.textContent='Send'}
}

function botFollowup(mode,label){
  BOT_MODE=mode;
  document.querySelectorAll('#botChips .chip-btn').forEach(b=>b.classList.toggle('on',b.textContent.trim()===({simple:'Explain simply','5-mark':'5-mark answer',quiz:'Quiz me',chat:'Ask anything'})[mode]));
  const msgs=(USER&&USER.syllbot)||[];const last=msgs[msgs.length-1];
  const q=$('botQ');if(!q)return;
  q.value=(label==='Give an example'?'Give a real-life example for: ':'')+(last?last.q:'');
  q.focus();toast(label+' — tap Send.');
}
function botWeakHelp(){
  const wt=(typeof weakTopics==='function'&&weakTopics()[0])?weakTopics()[0][0]:((profile().weak||[])[0]||'');
  if(!wt){toast('No weak topic yet — finish a mock first.');return}
  BOT_MODE='simple';
  const q=$('botQ');if(q){q.value='Explain my weak topic step by step with examples: '+wt;q.focus()}
  toast('Weak topic loaded — tap Send.');
}
function copyBotAnswer(i){
  const m=((USER&&USER.syllbot)||[])[i];if(!m)return;
  const text='Q: '+m.q+'\n\n'+m.a;
  if(navigator.clipboard&&navigator.clipboard.writeText)
    navigator.clipboard.writeText(text).then(()=>toast('Answer copied.')).catch(()=>toast('Copy blocked by browser.'));
  else toast('Copy not supported in this browser.');
}
function clearSyllbot(){
  openHold('Clear SYLLBOT chat?','<ul class="pts"><li>All saved SYLLBOT questions and answers will be deleted.</li><li>Your notes and other data stay safe.</li></ul>','HOLD TO CLEAR CHAT',async()=>{
    try{await api('clear-syllbot',{});toast('SYLLBOT chat cleared.');show('syllbot')}
    catch(e){toast(e.message)}
  });
}

/* ---------- PWA install ---------- */
let deferredInstall=null;
const INSTALL_DISMISS_KEY='syllabixai-install-dismissed';
function installDismissed(){
  try{return localStorage.getItem(INSTALL_DISMISS_KEY)==='1'}catch(e){return false}
}
function appIsInstalled(){
  return (window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches)||window.navigator.standalone===true;
}
function showInstallBtn(){
  if(installDismissed()||appIsInstalled())return;
  const b=$('installWrap');if(b)b.classList.add('on');
}
function hideInstallBtn(){
  const b=$('installWrap');if(b)b.classList.remove('on');
}
function dismissInstall(ev){
  if(ev){ev.preventDefault();ev.stopPropagation()}
  try{localStorage.setItem(INSTALL_DISMISS_KEY,'1')}catch(e){}
  hideInstallBtn();
}
window.addEventListener('beforeinstallprompt',e=>{
  e.preventDefault();deferredInstall=e;
  showInstallBtn();
});
window.addEventListener('appinstalled',()=>{
  deferredInstall=null;
  try{localStorage.setItem(INSTALL_DISMISS_KEY,'1')}catch(e){}
  hideInstallBtn();
  toast('SYLLABIXAI app installed.');
});
/* Never cover form controls while the student is typing */
document.addEventListener('focusin',e=>{
  if(e.target&&/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))document.body.classList.add('kb-open');
});
document.addEventListener('focusout',e=>{
  if(e.target&&/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)){
    setTimeout(()=>{if(!/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement||{}).tagName||''))document.body.classList.remove('kb-open')},120);
  }
});
async function installApp(){
  if(deferredInstall){
    deferredInstall.prompt();
    let outcome='';
    try{outcome=(await deferredInstall.userChoice).outcome}catch(e){}
    deferredInstall=null;
    if(outcome==='accepted'||outcome==='dismissed'){
      try{localStorage.setItem(INSTALL_DISMISS_KEY,'1')}catch(e){}
    }
    hideInstallBtn();
    return;
  }
  const ios=/iphone|ipad|ipod/i.test(navigator.userAgent);
  toast(ios?'iPhone: tap Share, then Add to Home Screen.':'Browser menu (⋮) → Install app / Add to Home screen.');
}
