/* ============================================================
 * 近代风云 · 历史对决  —  核心逻辑（全册21课版）
 * ============================================================ */

/* ---------- 角色：4种不同身份，有男有女 ---------- */
const CHARACTERS = [
  { id:'reporter', name:'执笔报人', role:'以笔为刃 · 记录真相', img:'char1_reporter.png' },
  { id:'student',  name:'寻路学子', role:'读书求索 · 寻找出路', img:'char2_student.png'  },
  { id:'soldier',  name:'从戎青年', role:'投笔从戎 · 坚定信念', img:'char3_soldier.png'  },
  { id:'worker',   name:'巧手女工', role:'勤劳朴实 · 双手筑基', img:'char4_worker.png'   }
];
const CHAR_PATH = p => 'assets/'+p;

/* ---------- 全局状态 ---------- */
const STATE = {
  p1Char:null, p2Char:null,
  selectedLessons:new Set(),
  bank:[],
  questions:[],
  order1:[], order2:[],
  idx:{p1:0,p2:0},
  result:{p1:{answers:[]},p2:{answers:[]}},
  hp:{p1:100,p2:100},
  answered:{p1:false,p2:false},
  timeStart:0, timerId:null, busy:false,
  historyKey:'history_battles_v2'
};

/* ---------- 工具 ---------- */
const $ = id => document.getElementById(id);
function shuffle(arr){const a=[...arr];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function toast(msg){const t=$('toast');t.textContent=msg;t.classList.add('show');clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove('show'),2200);}
function showScreen(id){
  // 题库管理页访问守卫：未解锁时不允许进入（防止控制台绕过）
  if(id==='screen-bank'&&!STATE.bankUnlocked){openBankLock();return;}
  document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active'));
  const el=$(id);if(el)el.classList.add('active');
  window.scrollTo(0,0);
}

/* ---------- 题库管理密码保护 ---------- */
// 密码不明文存放：仅保存 FNV-1a 哈希，源码里看不到原始密码
const BANK_PWD_HASH=927548494;
function hashPwd(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function openBankLock(){
  $('bank-pwd-input').value='';$('bank-pwd-msg').textContent='';
  $('bank-lock').classList.remove('hidden');
  setTimeout(()=>$('bank-pwd-input').focus(),60);
}
function closeBankLock(){$('bank-lock').classList.add('hidden');}
function verifyBankPwd(){
  const v=$('bank-pwd-input').value;
  if(!v){$('bank-pwd-msg').textContent='请输入密码';return;}
  if(hashPwd(v)!==BANK_PWD_HASH){
    STATE.bankPwdFails=(STATE.bankPwdFails||0)+1;
    $('bank-pwd-msg').textContent='密码错误，请重新输入（'+STATE.bankPwdFails+' 次）';
    $('bank-pwd-input').value='';
    const card=document.querySelector('.lock-card');card.classList.remove('shake');void card.offsetWidth;card.classList.add('shake');
    beep('wrong');
    return;
  }
  STATE.bankPwdFails=0;STATE.bankUnlocked=true;
  closeBankLock();
  STATE.bank=getBank();renderBank();showScreen('screen-bank');
  beep('select');
}
$('bank-pwd-ok').onclick=verifyBankPwd;
$('bank-pwd-cancel').onclick=closeBankLock;
$('bank-pwd-input').onkeydown=e=>{if(e.key==='Enter')verifyBankPwd();};
function getBank(){
  try{const c=localStorage.getItem('custom_question_bank');if(c){const a=JSON.parse(c);if(Array.isArray(a)&&a.length)return a;}}catch(e){}
  return (typeof QUESTION_BANK!=='undefined')?QUESTION_BANK:[];
}
function unlockedLessons(){
  if(typeof UNLOCKED_LESSONS!=='undefined'&&UNLOCKED_LESSONS.length) return UNLOCKED_LESSONS;
  return (typeof LESSONS!=='undefined')?LESSONS.filter(l=>l.unlocked).map(l=>l.no):[];
}
function saveHistory(set){try{let h=JSON.parse(localStorage.getItem(STATE.historyKey)||'[]');h.push(set);if(h.length>30)h=h.slice(-30);localStorage.setItem(STATE.historyKey,JSON.stringify(h));}catch(e){}}
function getHistory(){try{return JSON.parse(localStorage.getItem(STATE.historyKey)||'[]');}catch(e){return [];}}

/* ---------- 音效（Web Audio 合成，无外部文件） ---------- */
const AC=window.AudioContext||window.webkitAudioContext; let audioCtx=null;
function tone(freq,dur,type,vol,delay,slideTo){
  try{
    if(!AC)return; if(!audioCtx)audioCtx=new AC();
    const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.connect(g);g.connect(audioCtx.destination);
    const t=audioCtx.currentTime+(delay||0);
    o.type=type||'sine';o.frequency.setValueAtTime(freq,t);
    if(slideTo)o.frequency.exponentialRampToValueAtTime(slideTo,t+dur);
    g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(vol||.12,t+.01);
    g.gain.exponentialRampToValueAtTime(.0001,t+dur);
    o.start(t);o.stop(t+dur+.02);
  }catch(e){}
}
function beep(type){
  switch(type){
    case 'click':   tone(660,.07,'sine',.06); break;
    case 'select':  tone(520,.08,'sine',.08);tone(780,.1,'sine',.06,.06); break;
    case 'start':   tone(392,.15,'triangle',.1);tone(523,.15,'triangle',.1,.13);tone(659,.25,'triangle',.12,.26); break;
    case 'hit':     tone(150,.16,'triangle',.2,0,55);tone(440,.07,'sine',.1);tone(220,.1,'triangle',.08,.04,110); break;
    case 'wrong':   tone(392,.14,'triangle',.13);tone(311,.24,'triangle',.11,.13);tone(196,.2,'sine',.07,.03); break;
    case 'correct': tone(523,.1,'sine',.1);tone(659,.1,'sine',.1,.09);tone(784,.16,'sine',.12,.18); break;
    case 'lowhp':   tone(200,.15,'square',.1);tone(160,.2,'square',.1,.18); break;
    case 'win':     playVictory(); break;
    default:        tone(520,.12,'sine',.08);
  }
}
/* 胜利号角：上行大三和弦 + 华彩 */
function playVictory(){
  const seq=[523,659,784,1047,784,1047,1319];
  seq.forEach((f,i)=>tone(f,i===6?.5:.18,'triangle',.14,i*.13));
  [261,329,392].forEach(f=>tone(f,.7,'sine',.08,.05));
  tone(1047,.6,'sine',.1,.85);
}

/* ============================================================
 * 首页 & 题库管理
 * ============================================================ */
/* 清空角色与选课状态，保证每次从首页开始都是全新一局 */
function resetSetupState(){
  STATE.p1Char=null;STATE.p2Char=null;STATE.selectedLessons.clear();
  document.querySelectorAll('.char-card').forEach(c=>c.classList.remove('selected','locked'));
  document.querySelectorAll('#unit-select input').forEach(c=>c.checked=false);
  if($('selected-char-p1'))$('selected-char-p1').textContent='尚未选择';
  if($('selected-char-p2'))$('selected-char-p2').textContent='尚未选择';
  updateLessonCount();
}
$('btn-start').onclick=()=>{resetSetupState();STATE.bank=getBank();buildSetup();showScreen('screen-setup');};
$('btn-bank').onclick=()=>openBankLock();
$('btn-bank-back').onclick=()=>{STATE.bankUnlocked=false;showScreen('screen-home');};
function renderBank(){
  const bank=STATE.bank.length?STATE.bank:getBank();
  const lessons=new Set(bank.map(q=>q.lesson));
  const diff=[1,2,3].map(d=>bank.filter(q=>q.difficulty===d).length);
  $('bank-stats').innerHTML=`
    <div class="stat-box"><div class="stat-num">${bank.length}</div><div class="stat-label">题目总数</div></div>
    <div class="stat-box"><div class="stat-num">${lessons.size}</div><div class="stat-label">覆盖课次</div></div>
    <div class="stat-box"><div class="stat-num">${diff[0]}/${diff[1]}/${diff[2]}</div><div class="stat-label">易/中/难</div></div>
    <div class="stat-box"><div class="stat-num">${unlockedLessons().length}</div><div class="stat-label">已解锁课</div></div>`;
}
$('btn-export').onclick=()=>{
  const blob=new Blob([JSON.stringify(STATE.bank,null,2)],{type:'application/json'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='八上历史全册题库.json';a.click();URL.revokeObjectURL(a.href);toast('题库已导出');
};
$('btn-import-toggle').onclick=()=>$('import-area').classList.remove('hidden');
$('btn-import-cancel').onclick=()=>$('import-area').classList.add('hidden');
$('btn-import-confirm').onclick=()=>{
  try{
    const arr=JSON.parse($('import-text').value);
    if(!Array.isArray(arr)||!arr.length)throw new Error('不是有效数组');
    const ok=arr.every(q=>q.id&&q.lesson&&q.q&&Array.isArray(q.options)&&q.options.length===4&&['A','B','C','D'].includes(q.answer));
    if(!ok)throw new Error('题目字段不完整或答案非法');
    localStorage.setItem('custom_question_bank',JSON.stringify(arr));STATE.bank=arr;renderBank();
    $('import-area').classList.add('hidden');$('import-msg').textContent='';toast('导入成功，共 '+arr.length+' 题');
  }catch(e){$('import-msg').textContent='导入失败：'+e.message;}
};
$('btn-reset-bank').onclick=()=>{localStorage.removeItem('custom_question_bank');STATE.bank=(typeof QUESTION_BANK!=='undefined')?QUESTION_BANK:[];renderBank();toast('已恢复默认题库（1844题）');};

/* ============================================================
 * 设置页
 * ============================================================ */
function buildSetup(){
  ['p1','p2'].forEach(p=>{
    const grid=$('char-grid-'+p);
    grid.innerHTML=CHARACTERS.map((c,i)=>`
      <div class="char-card" data-char="${c.id}" data-idx="${i}" title="${c.name}：${c.role}">
        <img src="${CHAR_PATH(c.img)}" alt="${c.name}">
        <div class="char-mask"></div>
        <div class="char-name">${c.name}</div>
        <div class="char-role">${c.role.split(' · ')[0]}</div>
      </div>`).join('');
    grid.querySelectorAll('.char-card').forEach(card=>{
      card.onclick=()=>{
        const c=CHARACTERS[+card.dataset.idx];
        const key=p==='p1'?'p1Char':'p2Char';
        const other=p==='p1'?STATE.p2Char:STATE.p1Char;
        if(other&&other.id===c.id){toast('该角色已被对方选用，请另选一个');return;}
        STATE[key]=c;
        grid.querySelectorAll('.char-card').forEach(x=>x.classList.remove('selected'));
        card.classList.add('selected');
        $('selected-char-'+p).textContent='已选：'+c.name+' · '+c.role;
        refreshCharLocks();
        beep('select');
      };
    });
  });
  refreshCharLocks();
  // 只显示已解锁课（第1-21课）
  const unlocked=unlockedLessons();
  const lessons=(typeof LESSONS!=='undefined')?LESSONS.filter(l=>unlocked.includes(l.no)):[];
  const groups={}; lessons.forEach(l=>{(groups[l.unit]=groups[l.unit]||[]).push(l);});
  $('unit-select').innerHTML=Object.keys(groups).map(u=>`
    <div class="unit-group">
      <div class="unit-title">${u}</div>
      <div class="lesson-list">${groups[u].map(l=>`
        <label class="lesson-item"><input type="checkbox" value="${l.no}"><span>${l.no}. ${l.name}</span></label>`).join('')}</div>
    </div>`).join('');
  $('unit-select').querySelectorAll('input').forEach(cb=>{
    cb.onchange=()=>{if(cb.checked)STATE.selectedLessons.add(+cb.value);else STATE.selectedLessons.delete(+cb.value);updateLessonCount();};
  });
  updateLessonCount();
}
/* 一方选中的角色，在另一方面板中锁定，避免双方重复选择 */
function refreshCharLocks(){
  ['p1','p2'].forEach(p=>{
    const other=p==='p1'?STATE.p2Char:STATE.p1Char;
    const grid=$('char-grid-'+p); if(!grid)return;
    grid.querySelectorAll('.char-card').forEach(card=>{
      const c=CHARACTERS[+card.dataset.idx];
      const locked=!!(other&&other.id===c.id);
      card.classList.toggle('locked',locked);
      card.title=locked?'该角色已被对方选用':(c.name+'：'+c.role);
    });
  });
}
function updateLessonCount(){$('lesson-count').textContent=STATE.selectedLessons.size;}
$('btn-select-all').onclick=()=>{
  $('unit-select').querySelectorAll('input').forEach(cb=>cb.checked=true);
  STATE.selectedLessons=new Set(unlockedLessons());updateLessonCount();toast('已全选第1-21课');
};
$('btn-clear-all').onclick=()=>{$('unit-select').querySelectorAll('input').forEach(cb=>cb.checked=false);STATE.selectedLessons.clear();updateLessonCount();};
$('btn-setup-back').onclick=()=>{resetSetupState();showScreen('screen-home');};
$('btn-setup-next').onclick=()=>{
  if(!STATE.p1Char||!STATE.p2Char){toast('请双方分别选择角色');return;}
  if(STATE.selectedLessons.size===0){toast('请至少选择一课');return;}
  showScreen('screen-reminder');
};
$('btn-reminder-back').onclick=()=>showScreen('screen-setup');
$('btn-battle-start').onclick=()=>{
  const pool=STATE.bank.filter(q=>STATE.selectedLessons.has(q.lesson));
  if(pool.length<10){toast('所选范围仅'+pool.length+'题，不足10题，请多选几课');return;}
  beep('start');prepareBattle();showScreen('screen-battle');startBattle();
};

/* ============================================================
 * 抽题：场次不重复 + 双方题目相同 + 时序间隔（相似题错开）
 * ============================================================ */
function pickQuestions(){
  const pool=STATE.bank.filter(q=>STATE.selectedLessons.has(q.lesson));
  const history=getHistory();
  let chosen=null;
  for(let a=0;a<60;a++){
    const c=shuffle(pool).slice(0,10);
    const sig=c.map(q=>q.id).sort().join('|');
    if(!history.includes(sig)){chosen=c;break;}
  }
  if(!chosen)chosen=shuffle(pool).slice(0,10);
  saveHistory(chosen.map(q=>q.id).sort().join('|'));
  return chosen;
}
/* 生成双方顺序：同题不同序 + 同一题间隔>=3（硬） + 同学科错开（软） */
function generateOrders(questions){
  const n=questions.length;
  const base=[...Array(n).keys()];
  let o1=shuffle(base), o2=null;
  const gapOK=cand=>{for(let p=0;p<n;p++){if(Math.abs(p-cand.indexOf(o1[p]))<3)return false;}return true;};
  const lessonOK=cand=>{for(let p=0;p<n;p++){if(questions[o1[p]].lesson===questions[cand[p]].lesson)return false;}return true;};
  // 第一优先：同时满足"同题间隔>=3"和"同学科错开"
  for(let t=0;t<10000;t++){
    const cand=shuffle(base);
    if(gapOK(cand)&&lessonOK(cand)){o2=cand;break;}
  }
  // 第二优先：只保证硬约束"同题间隔>=3"
  if(!o2){for(let t=0;t<10000;t++){const cand=shuffle(base);if(gapOK(cand)){o2=cand;break;}}}
  // 兜底：循环偏移，位置差恒为5（数学上保证>=3）
  if(!o2){const shift=Math.floor(n/2);o2=o1.map((_,i)=>o1[(i+shift)%n]);}
  return {o1,o2};
}

/* ============================================================
 * 对战
 * ============================================================ */
function prepareBattle(){
  STATE.questions=pickQuestions()||[];
  const {o1,o2}=generateOrders(STATE.questions);
  STATE.order1=o1; STATE.order2=o2;
  STATE.idx={p1:0,p2:0};
  STATE.result={p1:{answers:[]},p2:{answers:[]}};
  STATE.hp={p1:100,p2:100};
  STATE.answered={p1:false,p2:false};
  STATE.busy=false;
  $('stage-name-p1').textContent=STATE.p1Char.name;
  $('stage-name-p2').textContent=STATE.p2Char.name;
  $('stage-avatar-p1').innerHTML=`<img src="${CHAR_PATH(STATE.p1Char.img)}" alt="${STATE.p1Char.name}">`;
  $('stage-avatar-p2').innerHTML=`<img src="${CHAR_PATH(STATE.p2Char.img)}" alt="${STATE.p2Char.name}">`;
  updateHP('p1');updateHP('p2');
  renderQuestion('p1');renderQuestion('p2');updateStats();
}
function currentQuestion(p){const i=STATE['order'+p.slice(1)][STATE.idx[p]];return STATE.questions[i];}
function renderQuestion(p){
  const panel=$('qbody-'+p); STATE.answered[p]=false;
  if(STATE.idx[p]>=10){panel.innerHTML='<div class="q-knockout"><h3>已作答完毕</h3><p>等待对手…</p></div>';return;}
  const q=currentQuestion(p);
  panel.innerHTML=`
    <div class="q-meta">
      <span class="q-num">第 ${STATE.idx[p]+1}/10 题</span>
      <span class="q-lesson">第${q.lesson}课 · ${q.lessonName}</span>
      <span class="q-diff">${'★'.repeat(q.difficulty||1)}</span>
    </div>
    <div class="q-text">${q.q}</div>
    ${q.table?`<div class="q-table"><img src="${q.table}" alt="题目表格" class="q-table-img" data-src="${q.table}" title="点击放大"></div>`:''}
    ${(()=>{const arr=q.images&&q.images.length?q.images:(q.image?[q.image]:[]);return arr.length?`<button type="button" class="q-img-reveal" data-srcs="${encodeURIComponent(JSON.stringify(arr))}">【点击查看图片】</button>`:'';})()}
    <div class="q-options">${q.options.map((o,i)=>`
      <div class="q-option" data-key="${'ABCD'[i]}"><span class="opt-key">${'ABCD'[i]}</span><span>${o}</span></div>`).join('')}</div>
    <div class="q-feedback" style="display:none"></div>`;
  panel.querySelectorAll('.q-option').forEach(op=>op.onclick=()=>answer(p,op.dataset.key));
  const rev=panel.querySelector('.q-img-reveal');if(rev)rev.onclick=()=>revealImages(rev);
  fitQuestion(panel);
  updateRoundLabel();
}
/* 自适应：题目内容超出时逐步缩小字号，保证一屏完整显示不滚动 */
function fitQuestion(panel){
  const body=panel.querySelector('.question-body');
  if(!body)return;
  body.style.setProperty('--qscale','1');
  const txt=body.querySelector('.q-text');
  const opts=[...body.querySelectorAll('.q-option')];
  const imgs=[...body.querySelectorAll('.q-image')];
  imgs.forEach(img=>{img.style.maxHeight='';});
  let scale=1;
  // 循环缩小直到内容高度 <= 容器高度（含图片题）
  for(let i=0;i<12;i++){
    if(body.scrollHeight<=body.clientHeight+2)break;
    scale-=0.06;
    if(txt)txt.style.fontSize=`calc(clamp(16px,1.45vw,20px) * ${scale})`;
    opts.forEach(o=>o.style.fontSize=`calc(15px * ${scale})`);
    if(txt)txt.style.marginBottom=(16*scale)+'px';
    imgs.forEach(img=>{img.style.maxHeight=`calc(14vh * ${scale})`;});
  }
}
function updateRoundLabel(){const done=Math.max(STATE.idx.p1,STATE.idx.p2);$('round-label').textContent=`第 ${Math.min(done+1,10)} / 10 题`;}
function startBattle(){
  $('battle-timer').textContent='0.0';STATE.timeStart=Date.now();clearInterval(STATE.timerId);
  STATE.timerId=setInterval(()=>{if($('screen-battle').classList.contains('active'))$('battle-timer').textContent=((Date.now()-STATE.timeStart)/1000).toFixed(1);},100);
}
function answer(p,key){
  if(STATE.answered[p]||STATE.busy)return;
  const q=currentQuestion(p); if(!q)return;
  // 有图片的题必须先点击查看图片才能作答
  const panelCheck=$('qbody-'+p);
  const revealBtn=panelCheck.querySelector('.q-img-reveal');
  if(revealBtn&&!revealBtn.classList.contains('revealed')){
    toast('本题含图片，请先点击【点击查看图片】查看后再作答');
    beep('wrong');
    return;
  }
  STATE.answered[p]=true;
  const correct=key===q.answer;
  const elapsed=+((Date.now()-STATE.timeStart)/1000).toFixed(1);
  STATE.result[p].answers.push({qid:q.id,lesson:q.lesson,lessonName:q.lessonName,q:q.q,image:q.image,images:q.images,table:q.table,options:q.options,answer:q.answer,your:key,correct,time:elapsed,analysis:q.analysis});
  const panel=$('qbody-'+p);
  panel.querySelectorAll('.q-option').forEach(op=>{op.classList.add('locked');if(op.dataset.key===q.answer)op.classList.add('correct');else if(op.dataset.key===key)op.classList.add('wrong');});
  const fb=panel.querySelector('.q-feedback');fb.style.display='block';fb.className='q-feedback '+(correct?'ok':'no');
  fb.innerHTML=correct?`✓ 回答正确！用时 ${elapsed}s`:`✗ 回答错误，正确答案 ${q.answer}`;

  const other=p==='p1'?'p2':'p1';
  if(correct){
    const dmg=8+Math.max(0,Math.min(4,4-Math.floor(elapsed/2)));
    STATE.hp[other]=Math.max(0,STATE.hp[other]-dmg);
    updateHP(other);beep('correct');
    setTimeout(()=>beep('hit'),120);
    playAttack(p);     // 己方进攻动画
    playHurt(other);   // 对方受击动画
    showHit(other,dmg,false);flashScreen(other);
  }else{
    STATE.hp[p]=Math.max(0,STATE.hp[p]-6);
    updateHP(p);beep('wrong');
    playHurt(p);       // 己方受击动画
    showHit(p,6,true);
  }
  updateStats();
  STATE.idx[p]++;
  setTimeout(()=>{
    if(STATE.idx[p]>=10||STATE.hp[p]<=0||STATE.hp[other]<=0){
      panel.innerHTML=`<div class="q-knockout"><h3>${STATE.hp[p]<=0?'惜败':(STATE.hp[other]<=0?'完胜':'已作答完毕')}</h3><p>等待结算…</p></div>`;
    }else renderQuestion(p);
    checkBattleEnd();
  },1200);
}
/* 进攻动画：角色向对方冲刺 */
function playAttack(p){
  const el=$('stage-p'+p.slice(1));
  el.classList.remove('attacking');void el.offsetWidth;el.classList.add('attacking');
  setTimeout(()=>el.classList.remove('attacking'),600);
  // 斩击光效
  const slash=document.createElement('div');slash.className='slash-effect '+(p==='p1'?'slash-right':'slash-left');
  $('fx-layer').appendChild(slash);setTimeout(()=>slash.remove(),500);
}
/* 受击动画：角色后退、闪红、震动 */
function playHurt(p){
  const el=$('stage-p'+p.slice(1));
  el.classList.remove('hurt');void el.offsetWidth;el.classList.add('hurt');
  setTimeout(()=>el.classList.remove('hurt'),600);
}
function updateHP(p){
  const prev=parseInt($('hp-text-'+p).textContent)||100;
  $('hp-fill-'+p).style.width=STATE.hp[p]+'%';$('hp-text-'+p).textContent=STATE.hp[p];
  if(prev>=30&&STATE.hp[p]<30&&STATE.hp[p]>0){beep('lowhp');toast(STATE[p==='p1'?'p1Char':'p2Char'].name+' 血量告急！');}
}
function updateStats(){['p1','p2'].forEach(p=>{const a=STATE.result[p].answers;$('stat-'+p).textContent=`正确 ${a.filter(x=>x.correct).length} / ${a.length}`;});}
function showHit(target,dmg,isSelf){
  const el=document.createElement('div');el.className='dmg-num'+(isSelf?' heal':'');
  el.textContent=(isSelf?'−':'-')+dmg;
  const r=$('stage-p'+target.slice(1)).getBoundingClientRect();
  el.style.left=(r.left+r.width/2-20)+'px';el.style.top=(r.top+30)+'px';
  $('damage-float').appendChild(el);setTimeout(()=>el.remove(),1250);
}
function flashScreen(target){
  const el=document.createElement('div');el.className='fx-flash';
  const r=$('stage-p'+target.slice(1)).getBoundingClientRect();
  el.style.setProperty('--x',(r.left+r.width/2)+'px');el.style.setProperty('--y',(r.top+r.height/2)+'px');
  $('fx-layer').appendChild(el);setTimeout(()=>el.remove(),520);
}
function checkBattleEnd(){
  if(STATE.busy)return;
  const done=STATE.idx.p1>=10&&STATE.idx.p2>=10;
  const ko=STATE.hp.p1<=0||STATE.hp.p2<=0;
  if(done||ko){STATE.busy=true;clearInterval(STATE.timerId);setTimeout(showResult,800);}
}

/* ============================================================
 * 结算
 * ============================================================ */
function showResult(){
  const a1=STATE.result.p1.answers,a2=STATE.result.p2.answers;
  const c1=a1.filter(x=>x.correct).length,c2=a2.filter(x=>x.correct).length;
  const acc1=a1.length?Math.round(c1/a1.length*100):0,acc2=a2.length?Math.round(c2/a2.length*100):0;
  const t1=a1.reduce((s,x)=>s+x.time,0),t2=a2.reduce((s,x)=>s+x.time,0);
  const avg1=a1.length?(t1/a1.length).toFixed(1):'0.0',avg2=a2.length?(t2/a2.length).toFixed(1):'0.0';
  // 左右分栏数据填充
  $('side-avatar-p1').innerHTML=`<img src="${CHAR_PATH(STATE.p1Char.img)}" alt="${STATE.p1Char.name}">`;
  $('side-avatar-p2').innerHTML=`<img src="${CHAR_PATH(STATE.p2Char.img)}" alt="${STATE.p2Char.name}">`;
  $('side-name-p1').textContent=STATE.p1Char.name+' · 玩家一';
  $('side-name-p2').textContent=STATE.p2Char.name+' · 玩家二';
  $('side-acc-p1').textContent=acc1+'%';$('side-acc-p2').textContent=acc2+'%';
  $('side-detail-p1').innerHTML=`答对 ${c1}/${a1.length} 题 · 平均 ${avg1}s/题`;
  $('side-detail-p2').innerHTML=`答对 ${c2}/${a2.length} 题 · 平均 ${avg2}s/题`;
  let winner=null;
  if(acc1>acc2)winner='p1';else if(acc2>acc1)winner='p2';
  else if(avg1<avg2)winner='p1';else if(avg2<avg1)winner='p2';
  $('result-side-p1').classList.toggle('winner',winner==='p1');
  $('result-side-p2').classList.toggle('winner',winner==='p2');
  const banner=$('victory-banner');
  banner.classList.toggle('champion',!!winner);
  if(winner){
    const wn=winner==='p1'?STATE.p1Char.name:STATE.p2Char.name;
    $('result-title').textContent='★ '+wn+' 胜出 ★';
    $('result-subtitle').textContent=acc1===acc2?'正确率相同，以速度取胜 · 实至名归':'正确率更高，赢得本局对决 · 荣耀加冕';
  }else{
    $('result-title').textContent='势均力敌';
    $('result-subtitle').textContent='双方正确率与用时均相同 · 平分秋色';
  }
  $('result-content-p1').innerHTML=buildResultContent(a1,'玩家一',STATE.p1Char.name);
  $('result-content-p2').innerHTML=buildResultContent(a2,'玩家二',STATE.p2Char.name);
  showScreen('screen-result');
  beep('win');
  if(winner)launchConfetti();
  // 任一方正确率低于 50%：冻结两分钟（仍可查看正确率与错题）
  if(acc1<50||acc2<50)setTimeout(startFreeze,350);
}

/* ============================================================
 * 低正确率冻结（任一方低于50%，全屏冻结两分钟）
 * 提示与两侧按钮文案一一对应；点击后中间冻结保留、两侧展开错题分析
 * ============================================================ */
const FREEZE_ITEMS=[
  {quote:'菜就多练，错就沉淀',        btn:'开始沉淀'},
  {quote:'学习仍未成功，同志仍需努力', btn:'开始努力'},
  {quote:'历史学习任重道远',          btn:'开始学习'}
];
const FREEZE_MS=120000; // 两分钟
let freezeItem=null;
let lastFreezeIdx=-1;
function pickFreezeItem(){
  // 随机且不与上一次相同，保证三句都会出现
  let i=Math.floor(Math.random()*FREEZE_ITEMS.length);
  if(i===lastFreezeIdx)i=(i+1+Math.floor(Math.random()*(FREEZE_ITEMS.length-1)))%FREEZE_ITEMS.length;
  lastFreezeIdx=i;
  return FREEZE_ITEMS[i];
}
function applyFreezeItem(item){
  freezeItem=item;
  $('freeze-quote').textContent=item.quote;
  $('freeze-btn-left').textContent=item.btn;
  $('freeze-btn-right').textContent=item.btn;
  try{sessionStorage.setItem('battle_freeze_item',String(FREEZE_ITEMS.indexOf(item)));}catch(e){}
}
function fillFreezeSides(){
  // 把本局双方正确率与错题分析填充到冻结画面两侧（缓存以便刷新恢复）
  const h1=$('result-content-p1').innerHTML,h2=$('result-content-p2').innerHTML;
  const a1=$('side-acc-p1').textContent,a2=$('side-acc-p2').textContent;
  const n1=$('side-name-p1').textContent,n2=$('side-name-p2').textContent;
  $('freeze-side-head-p1').innerHTML=`${n1}<span class="acc">${a1}</span>`;
  $('freeze-side-head-p2').innerHTML=`${n2}<span class="acc">${a2}</span>`;
  $('freeze-side-body-p1').innerHTML=h1;
  $('freeze-side-body-p2').innerHTML=h2;
  try{sessionStorage.setItem('battle_freeze_sides',JSON.stringify({h1,h2,a1,a2,n1,n2}));}catch(e){}
}
function restoreFreezeSides(){
  let d=null;try{d=JSON.parse(sessionStorage.getItem('battle_freeze_sides')||'null');}catch(e){}
  if(!d)return;
  $('freeze-side-head-p1').innerHTML=`${d.n1}<span class="acc">${d.a1}</span>`;
  $('freeze-side-head-p2').innerHTML=`${d.n2}<span class="acc">${d.a2}</span>`;
  $('freeze-side-body-p1').innerHTML=d.h1;
  $('freeze-side-body-p2').innerHTML=d.h2;
}
function collapseFreezeSides(){
  $('freeze-stage').classList.remove('expanded');
  $('freeze-side-content-p1').classList.add('hidden');
  $('freeze-side-content-p2').classList.add('hidden');
  $('freeze-btn-left').classList.remove('hidden');
  $('freeze-btn-right').classList.remove('hidden');
}
function expandFreezeSides(){
  $('freeze-stage').classList.add('expanded');
  $('freeze-side-content-p1').classList.remove('hidden');
  $('freeze-side-content-p2').classList.remove('hidden');
  $('freeze-btn-left').classList.add('hidden');
  $('freeze-btn-right').classList.add('hidden');
  beep('select');
}
function startFreeze(){
  const until=Date.now()+FREEZE_MS;
  try{sessionStorage.setItem('battle_freeze_until',String(until));}catch(e){}
  applyFreezeItem(pickFreezeItem());
  collapseFreezeSides();
  fillFreezeSides();
  $('freeze-overlay').classList.remove('hidden');
  document.querySelector('.result-actions').classList.add('frozen');
  tickFreeze();
  clearInterval(STATE.freezeTimer);
  STATE.freezeTimer=setInterval(tickFreeze,1000);
  beep('wrong');
}
function tickFreeze(){
  let until=0;try{until=+(sessionStorage.getItem('battle_freeze_until')||0);}catch(e){}
  const left=until-Date.now();
  if(left<=0){endFreeze();return;}
  const totalSec=Math.ceil(left/1000);
  const mm=String(Math.floor(totalSec/60)).padStart(2,'0');
  const ss=String(totalSec%60).padStart(2,'0');
  $('freeze-remain').textContent=mm+':'+ss;
  $('freeze-bar-fill').style.width=(left/FREEZE_MS*100)+'%';
}
function endFreeze(){
  clearInterval(STATE.freezeTimer);STATE.freezeTimer=null;
  try{sessionStorage.removeItem('battle_freeze_until');sessionStorage.removeItem('battle_freeze_sides');}catch(e){}
  $('freeze-overlay').classList.add('hidden');
  collapseFreezeSides();
  document.querySelector('.result-actions').classList.remove('frozen');
}
$('freeze-btn-left').onclick=expandFreezeSides;
$('freeze-btn-right').onclick=expandFreezeSides;
// 刷新后仍处于冻结期则继续冻结，防止刷新绕过
function resumeFreezeIfNeeded(){
  let until=0;try{until=+(sessionStorage.getItem('battle_freeze_until')||0);}catch(e){}
  if(until&&Date.now()<until){
    // 刷新恢复时使用同一条提示，避免重新随机造成"总是同一句"的错觉
    let idx=0;try{idx=+(sessionStorage.getItem('battle_freeze_item')||0);}catch(e){}
    if(!(idx>=0&&idx<FREEZE_ITEMS.length))idx=Math.floor(Math.random()*FREEZE_ITEMS.length);
    lastFreezeIdx=idx;
    applyFreezeItem(FREEZE_ITEMS[idx]);
    collapseFreezeSides();
    restoreFreezeSides();
    $('freeze-overlay').classList.remove('hidden');
    document.querySelector('.result-actions').classList.add('frozen');
    tickFreeze();
    STATE.freezeTimer=setInterval(tickFreeze,1000);
  }else if(until){endFreeze();}
}
resumeFreezeIfNeeded();
function buildResultContent(answers,player,name){
  const wrongs=answers.filter(a=>!a.correct);
  let html='';
  if(!wrongs.length)html=`<div class="no-wrong">✓ ${name} 全部答对，功底扎实！</div>`;
  else{
    html=`<div style="color:var(--gold-bright);font-size:17px;letter-spacing:2px;margin-bottom:12px">共 ${wrongs.length} 道错题 · 逐题解析</div>`;
    wrongs.forEach((a,i)=>{
      html+=`<div class="wrong-item">
        <div class="wrong-q">${i+1}. [第${a.lesson}课 ${a.lessonName}] ${a.q}</div>
        ${a.table?`<div class="wrong-imgs"><img class="wrong-img" src="${a.table}" data-src="${a.table}" alt="题目表格" title="点击放大"></div>`:''}
        ${(()=>{const arr=a.images&&a.images.length?a.images:(a.image?[a.image]:[]);return arr.length?`<div class="wrong-imgs">${arr.map(src=>`<img class="wrong-img" src="${src}" data-src="${src}" alt="题目图片" title="点击放大">`).join('')}</div>`:'';})()}
        <div class="wrong-options">${(a.options||[]).map((o,j)=>{
          const k='ABCD'[j],pick=k===a.your,right=k===a.answer;
          return `<div class="wrong-opt${right?' is-right':''}${pick&&!right?' is-picked':''}"><span class="opt-key">${k}</span><span class="opt-text">${o}</span>${right?'<span class="opt-tag right-tag">正确答案</span>':''}${pick&&!right?'<span class="opt-tag your-tag">你选的</span>':''}</div>`;
        }).join('')}</div>
        <div class="wrong-answer">你的答案：<span class="your">${a.your}</span>　正确答案：<span class="right">${a.answer}</span>　用时 ${a.time}s</div>
        <div class="wrong-analysis">${a.analysis.replace(/｜/g,'<br>')}</div></div>`;
    });
  }
  return html+buildAdvice(answers,player);
}
/* 逐题判断错因：知识点遗漏 / 审题失误 */
function classifyWrong(a){
  const q=a.q||'';
  const opts=a.options||[];
  const correct=opts[Math.max(0,'ABCD'.indexOf(a.answer))]||a.answer;
  const picked=opts[Math.max(0,'ABCD'.indexOf(a.your))]||a.your;
  const neg=/不属于|不正确|不是|错误的是|不包括|无关|不符合|不能|没有|无关项/;
  const limit=/直接原因|根本原因|标志着|标志|主要|最先|首先|开端|转折点|最为|最|准确的是|反映的是|表明的是|体现的是|说明/;
  let type='knowledge',label='知识点遗漏',tip='';
  if(neg.test(q)){
    type='reading';label='审题失误（漏看否定/限定）';
    tip=`题干有"不属于/不是/不正确"等否定或限定要求，你选了"${picked}"，正确答案是"${correct}"。做题先圈出否定词，再逐项排除。`;
  }else if(a.time&&a.time<2.5&&q.length>35){
    type='reading';label='审题失误（作答过快）';
    tip=`本题仅用 ${a.time}s，题干信息未读全。正确答案是"${correct}"，建议先读完整题干和四个选项再定答案。`;
  }else if(limit.test(q)){
    type='reading';label='审题失误（限定词未抓准）';
    tip=`题干问的是"直接/根本/标志/主要"等特定角度，你选了"${picked}"，正确答案是"${correct}"。先明确题目问的是什么，再对照选项。`;
  }else{
    tip=`第${a.lesson}课《${a.lessonName}》相关史实掌握不牢，你选了"${picked}"，正确答案是"${correct}"。回看该课教材，重点记时间、人物、标志事件和条约内容。`;
  }
  return {type,label,tip,lesson:a.lesson,lessonName:a.lessonName};
}
function buildAdvice(answers,player){
  const wrongs=answers.filter(a=>!a.correct),right=answers.length-wrongs.length;
  const avg=answers.length?(answers.reduce((s,a)=>s+a.time,0)/answers.length):0;
  let s='<div class="advice-box"><h4>做题建议</h4><p>';
  if(!wrongs.length){s+=`<strong>${player}：</strong>本组全部正确，基础扎实。建议保持节奏，用"时间—人物—影响"三线串联知识，形成知识网络。`;}
  else{
    const diag=wrongs.map(classifyWrong);
    const kn=diag.filter(d=>d.type==='knowledge'),rd=diag.filter(d=>d.type==='reading');
    const weak=[...new Set(diag.map(d=>`第${d.lesson}课${d.lessonName}`))].slice(0,3);
    s+=`<strong>${player}：</strong>本组正确 ${right}/${answers.length}（${answers.length?Math.round(right/answers.length*100):0}%）。${wrongs.length} 道错题中：<strong>知识点遗漏 ${kn.length} 题、审题失误 ${rd.length} 题</strong>；薄弱课次为 <strong>${weak.join('、')}</strong>。`;
    s+=`<br><strong>逐题诊断：</strong>`;
    diag.forEach((d,i)=>{s+=`<br>${i+1}. [第${d.lesson}课 ${d.lessonName}] <span style="color:${d.type==='reading'?'#ffb3a6':'#f0d68a'}">${d.label}</span>：${d.tip}`;});
    s+=`<br><strong>改进方向：</strong>`;
    const nums=['①','②','③','④'];let ni=0;
    if(kn.length)s+=`${nums[ni++]} 知识点遗漏 ${kn.length} 题——回看上述课次教材，用"时间—人物—事件—影响"整理笔记，重点补牢标志事件、条约内容与历史意义；`;
    if(rd.length)s+=`${nums[ni++]} 审题失误 ${rd.length} 题——作答前先圈题干中的时间、人物、否定词和"直接/根本/标志"等限定词，排除与限定不符的选项；`;
    if(avg<3&&wrongs.length>=3)s+=`${nums[ni++]} 平均用时仅 ${avg.toFixed(1)}s，明显偏快——本活动以正确率为先，宁可多想几秒。`;
    else if(avg>8)s+=`${nums[ni++]} 平均用时 ${avg.toFixed(1)}s，若为求准确反复犹豫，先锁定确信选项、跳过纠结题。`;
  }
  return s+'</p></div>';
}
/* 胜利礼花粒子 */
function launchConfetti(){
  const box=$('victory-confetti'); if(!box)return;
  box.innerHTML='';
  const colors=['#f0d68a','#d4af5f','#e0483a','#8fd86a','#fff3c0','#c9962f'];
  for(let i=0;i<60;i++){
    const p=document.createElement('div');
    p.className='confetti-piece';
    p.style.left=Math.random()*100+'%';
    p.style.background=colors[Math.floor(Math.random()*colors.length)];
    p.style.animationDuration=(1.8+Math.random()*2.2)+'s';
    p.style.animationDelay=(Math.random()*.6)+'s';
    p.style.width=(6+Math.random()*8)+'px';
    p.style.height=(10+Math.random()*12)+'px';
    box.appendChild(p);
  }
  setTimeout(()=>{box.innerHTML='';},4500);
}
/* 题目图片：点击【点击查看图片】后才在本题板块内放出，不遮挡另一方 */
function revealImages(btn){
  let arr=[];try{arr=JSON.parse(decodeURIComponent(btn.dataset.srcs||'[]'));}catch(e){}
  if(!arr.length)return;
  const panel=btn.closest('.question-panel');if(!panel)return;
  let box=panel.querySelector('.img-fill');
  if(!box){
    box=document.createElement('div');
    box.className='img-fill hidden';
    box.innerHTML='<div class="img-fill-body"></div><button type="button" class="btn btn-ghost img-fill-close">收起图片</button>';
    panel.appendChild(box);
    box.querySelector('.img-fill-close').onclick=()=>{box.classList.add('hidden');};
  }
  box.querySelector('.img-fill-body').innerHTML=arr.map(src=>`<img class="img-fill-pic" src="${src}" alt="题目图片">`).join('');
  box.classList.remove('hidden');
  btn.classList.add('revealed');btn.textContent='图片已展开';
  beep('select');
}
/* 题目图片点击放大：只在当前一方板块内展开，不影响另一方 */
function openImageZoom(img){
  const panel=img.closest('.question-panel,.result-side,.freeze-side'); if(!panel)return;
  let box=panel.querySelector('.panel-zoom');
  if(!box){
    box=document.createElement('div');
    box.className='panel-zoom hidden';
    box.innerHTML='<img class="panel-zoom-img" alt="题目图片放大查看"><button type="button" class="btn btn-ghost zoom-close">关闭</button>';
    panel.appendChild(box);
  }
  box.querySelector('.panel-zoom-img').src=img.dataset.src||img.src;
  box.classList.remove('hidden');
  beep('select');
}
function closeImageZoom(box){
  if(!box)return;
  box.classList.add('hidden');
  const im=box.querySelector('.panel-zoom-img'); if(im)im.src='';
}
document.addEventListener('click',e=>{
  if(!e.target.closest)return;
  const target=e.target.closest('.q-image,.wrong-img,.q-image-wrap,.q-table-img');
  if(target){
    const img=target.classList.contains('q-image-wrap')?target.querySelector('.q-image'):target;
    if(img)openImageZoom(img);
    return;
  }
  const closeBtn=e.target.closest('.zoom-close');
  if(closeBtn){closeImageZoom(closeBtn.closest('.panel-zoom'));return;}
  if(e.target.classList.contains('panel-zoom'))closeImageZoom(e.target);
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape')document.querySelectorAll('.panel-zoom:not(.hidden)').forEach(closeImageZoom);
});
$('btn-again').onclick=()=>{
  resetSetupState();buildSetup();showScreen('screen-setup');
};
$('btn-result-home').onclick=()=>showScreen('screen-home');
