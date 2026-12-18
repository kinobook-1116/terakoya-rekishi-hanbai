/* tools/build_sim.py が作る（もとはゲーム館の sims/template.html）。直接直さない。
   場面の中身（META・SUMMARY・CHAPTERS）は sim-loader.js が先に読みこむ */
const RANKS = META.ranks.map((n,i)=>({min:[95,80,60,0][i],name:n[1],face:n[0],msg:["ほぼ完ぺき！この時代はもう得意分野と言っていいね。","かなりの実力！まちがえたところだけ復習すれば完成だ。","いい調子。まぎらわしいところをもう一度チェックしよう。","ここから伸びる！下の復習リストとまとめを見て、もう一回挑戦しよう。"][i]}));

const app = document.getElementById("app");
const topEl = document.getElementById("top");
const pbar = document.getElementById("pbar");
const pfill = document.getElementById("pfill");
const TOTAL = CHAPTERS.reduce((a,c)=>a+c.scenes.length,0);
/* 問いの数：2段目（why）のない場面は1問 */
function NQ(s){ return s.why?2:1; }
function chapQ(c){ return c.scenes.reduce((a,s)=>a+NQ(s),0); }
function RQ(){ return retryList.reduce((a,r)=>a+NQ(CHAPTERS[r.ci].scenes[r.si]),0); }
const MARKS = ["ア","イ","ウ","エ","オ","カ"];
let state;

function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function toTop(){window.scrollTo({top:0,behavior:"smooth"});}

function renderTop(){
  if(state.review){topEl.innerHTML=`<span class="pill">🔁 復習モード</span><span class="pill">${ri+1} / ${retryList.length}</span>`;pbar.style.display="block";pfill.style.width=(ri/retryList.length*100)+"%";return;}
  if(state.mode==="title"){topEl.innerHTML="";pbar.style.display="none";return;}
  const c = CHAPTERS[state.ci];
  const label = state.mode==="final" ? "結果発表" : c.no+"　"+c.title;
  topEl.innerHTML = `<span class="pill" style="border-color:${c?c.color:'var(--line)'}">${label}</span>`;
  pbar.style.display="block";
  const planned = state.plan.reduce((a,i)=>a+chapQ(CHAPTERS[i]),0);
  pfill.style.width = (state.total/planned*100)+"%";
}

function titleScreen(){
  state = {mode:"title", review:false, tried:[]};
  renderTop();
  app.innerHTML = `
  <div class="card center">
    <div class="big-emoji">${META.icon}</div>
    <h1>${META.title}<br><span style="font-size:.7em">～${META.sub}～</span></h1>
    <p class="lead">${META.lead}<br><b>史実どおり</b>の助言ができるかな？</p>
    <div class="flow">${META.flow.map(f=>`<span>${f}</span>`).join("<b>▶</b>")}</div>
    <button class="btn main" onclick="startGame(CHAPTERS.map((c,i)=>i))">最初から通しでプレイ（全${TOTAL}場面）</button>
    <h3 style="text-align:left">📚 章をえらんでプレイ</h3>
    <div class="chap-list">
      ${CHAPTERS.map((c,i)=>`<button class="chap-btn" onclick="startGame([${i}])"><i style="background:${c.color}"></i><span>${c.no}　${c.title}</span><span class="small" style="margin-left:auto">${c.scenes.length}場面 ▶</span></button>`).join("")}
    </div>
    <p class="small" style="margin-top:14px">✍️マークの問題は、自分で答えを<b>打ちこむ</b>よ（ひらがなだと「漢字で書いてみよう」と教えてくれる）。まちがえたら4択で再チャレンジ。選ぶ問題でまちがえると…しばらく『もしもの歴史』が進んでから失敗！時をまきもどしてこたえなおそう。正答率に数えるのは、1回目で当てたときだけ。</p>
  </div>`;
}

function startGame(plan){
  state = {mode:"chap", review:false, tried:[], plan, pi:0, ci:plan[0], si:0, score:0, total:0, missed:[], answered:false, chapScore:{}};
  chapterIntro();
}

function chapterIntro(){
  state.mode="chap"; state.si=0; state.chapStart=state.score;
  const c = CHAPTERS[state.ci];
  renderTop();
  app.innerHTML = `
  <div class="card">
    <div class="chap-band" style="background:${c.color}">
      <div class="no">${c.no}</div>
      <div class="ttl">${c.title}</div>
      <div class="yr">${c.years}</div>
    </div>
    <div class="who"><div class="face">${c.leader.face}</div><div><div class="name">${c.leader.name}</div><div class="role">${c.leader.role}</div></div></div>
    <p style="font-weight:500">${c.intro}</p>
    <button class="btn main" onclick="scene()">はじめる（${c.scenes.length}場面）</button>
  </div>`;
  toTop();
}



function cur(){
  if(state.review){const r=retryList[ri];return {c:CHAPTERS[r.ci], s:CHAPTERS[r.ci].scenes[r.si], ci:r.ci, si:r.si};}
  return {c:CHAPTERS[state.ci], s:CHAPTERS[state.ci].scenes[state.si], ci:state.ci, si:state.si};
}
function whoOf(c,s){ return s.who || {face:c.leader.face, name:c.leader.name}; }
/* 何個えらぶか・地図でえらぶか（SC の cn / wn、cmap / wmap） */
function selN(s, step){ return step===1 ? (s.n1||1) : (s.why&&s.why.n||1); }
function stepMap(s, step){ return step===1 ? s.map1 : (s.why&&s.why.map); }
const MAPBB={jp:[128.0,30.6,146.2,45.7],ok:[126.8,25.8,146.8,45.8],kanto_pf:[138.2,34.55,141.0,37.25],kinki_pf:[134.0,33.4,137.0,35.85]};
function mapBase(b){ return (window.SIMMAPS||{})[b] || (window.MAPS||{})[b]; }
function mapXY(b,lon,lat){ const bb=(mapBase(b)&&mapBase(b).bb)||MAPBB[b], W=900, sx=W/(bb[2]-bb[0]), sy=sx/Math.cos((bb[1]+bb[3])/2*Math.PI/180); return [(lon-bb[0])*sx,(bb[3]-lat)*sy]; }
function mapHTML(list, mp, tried, handler){
  const B=mapBase(mp.b); if(!B) return "";
  const dots=list.map((x,i)=>{ const p=mp.p[x.t]; if(!p) return ""; const [X,Y]=mapXY(mp.b,p[0],p[1]); const t=tried.includes(i);
    return `<g class="mdot${t?" ng":""}" data-idx="${i}" onclick="${handler}(${i})"><circle cx="${X}" cy="${Y}" r="36" class="hit"/><circle cx="${X}" cy="${Y}" r="16" class="dot"/><text class="mlab" x="${X+(X>620?-24:24)}" y="${Y+9}" text-anchor="${X>620?"end":"start"}">${x.t}</text></g>`; }).join("");
  return `<div class="mapbox"><svg viewBox="0 0 ${B.w} ${B.h}" xmlns="http://www.w3.org/2000/svg">${B.svg}${dots}</svg></div><div class="small" style="text-align:center">●をタップしてこたえよう</div>`;
}
function stepList(s, step){ return step===1 ? s.choices : s.why.choices; }
function stepInput(s, step){ return step===1 ? s.in1 : s.why.input; }
function SCQ(step){ const x=cur(); const s=x.s; const t=String(s.text||"").replace(/<[^>]+>/g,"").replace(/\s+/g," "); return "[場面"+(x.si+1)+"] "+(s.year||"")+"「"+t.slice(0,45)+(t.length>45?"…":"")+"」"+(step===1?s.q:s.why.q); }
function stripName(q){ return q.replace(/^[^「]*「([\s\S]*)」$/,"$1"); }

function choicesHTML(list, order, tried, handler){
  return order.map((idx,k)=>{const t=tried.includes(idx);
    return `<button class="choice${t?" tried":""}" data-idx="${idx}" ${t?"disabled":""} onclick="${handler}(${idx})"><span class="mk">${t?"✕":MARKS[k]}</span><span>${list[idx].t}${t?'<span class="small">（失敗した答え）</span>':""}</span></button>`}).join("");
}
function inputHTML(){
  return `<div class="inbox">
    <input id="ansIn" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="ここに答えを入力" onkeydown="if(event.key==='Enter'&&!event.isComposing){submitInput()}">
    <button class="btn main" style="margin-top:10px" onclick="submitInput()">こたえる ✍️</button>
    <button class="btn sub" style="margin-top:8px;font-size:15px;padding:10px" onclick="giveUp()">わからない…（選択肢を見る）</button>
    <div id="hint"></div>
  </div>`;
}

function sceneHTML(){
  const {c,s} = cur();
  const w = whoOf(c,s);
  const sub = state.review ? `${c.no} ${c.title}` : `場面 ${state.si+1} / ${c.scenes.length}`;
  const step = state.step;
  const tried = step===1 ? state.tried1 : state.tried2;
  const list = stepList(s, step), order = step===1 ? state.order1 : state.order2;
  const useInput = stepInput(s, step) && !state.fb[step];
  const rewound = tried.length ? `<div class="rewind">⏪ 時をまきもどした！ もう一度、こたえなおそう</div>` : "";
  const fbNote = state.fb[step] && !tried.length ? `<div class="rewind" style="background:var(--gold);color:#3b2a05">🔁 選択肢から再チャレンジ！</div>` : "";
  const mp = stepMap(s, step);
  const body = useInput ? inputHTML() : (mp ? mapHTML(list, mp, tried, step===1?"pick":"pickWhy") : `<div>${choicesHTML(list, order, tried, step===1?"pick":"pickWhy")}</div>`);
  let top;
  if(step===1){
    top = `<div class="q">${s.q}${selN(s,1)>1&&!useInput?` <span class="tag">${selN(s,1)}つえらぶ</span>`:""}${useInput?' <span class="tag">✍️ 書いてこたえる</span>':''}</div>`;
  }else{
    const okc = s.choices.find(x=>x.ok);
    top = `<div class="adopted">${s.cq?`✅ 正解は「${okc.t}」！`:`✅ あなたのこたえ「${okc.t}」が採用された！`}</div>
      <div class="who" style="margin-top:12px"><div class="face">${w.face}</div><div class="name">${w.name}</div></div>
      <div class="bubble why">${stripName(s.why.q)}</div>
      <div class="q">${useInput?'書いてこたえよう <span class="tag">✍️</span>':(selN(s,2)>1?`<b>${selN(s,2)}つ</b>えらんで、こたえよう`:(stepMap(s,2)?'地図でこたえよう':'こたえて、説明しよう'))}</div>`;
  }
  return `
  <div class="card">
    ${rewound}${fbNote}
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span class="year">${s.year}</span><span class="small">${sub}</span></div>
    <div class="who"><div class="face">${w.face}</div><div class="name">${w.name}</div></div>
    <div class="bubble">${s.text}</div>
    ${top}${(state.qr&&state.qr[step])||""}
    <div id="hintArea">${hintHTML(step)}</div>
    ${body}
    <div id="res"></div>
  </div>`;
}

/* ヒント：場面の h（1段目）・wh（2段目）と、ことばの意味 g（その段の画面に出ている言葉だけ） */
function plain(x){ return String(x||"").replace(/<[^>]+>/g,""); }
function hintData(step){
  const {s} = cur();
  const h = step===1 ? s.hint1 : s.hint2;
  const showC = !(stepInput(s,step)&&!state.fb[step]) && !stepMap(s,step);
  const vis = step===1 ? plain(s.text)+plain(s.q)+(showC?s.choices.map(x=>x.t).join(""):"") : plain(s.why.q)+(showC?s.why.choices.map(x=>x.t).join(""):"");
  const words = (s.words||[]).filter(w=>vis.indexOf(w[0])>=0);
  return (h||words.length) ? {h, words} : null;
}
function hintHTML(step){
  const d = hintData(step); if(!d) return "";
  if(!state.hint[step]) return `<button class="hintbtn" onclick="openHint(${step})">💡 ヒント・ことばの意味</button>`;
  return `<div class="hintopen">${d.h?`<div class="hh">💡 ${d.h}</div>`:""}${d.words.length?`<dl>${d.words.map(w=>`<dt>📖 ${w[0]}：</dt><dd>${w[1]}</dd>`).join("")}</dl>`:""}</div>`;
}
function openHint(step){ state.hint[step]=true; const el=document.getElementById("hintArea"); if(el) el.innerHTML=hintHTML(step); }
function hintNote(step){ return state.hint&&state.hint[step] ? "ヒントを見た" : ""; }
function render(){ app.innerHTML = sceneHTML(); renderTop(); toTop(); }

function scene(){
  state.mode="scene"; state.answered=false; state.step=1; state.tried1=[]; state.tried2=[];
  state.fb={1:false,2:false}; state.tallied={1:false,2:false}; state.hint={1:false,2:false};
  const {s,c} = cur();
  /* 一度でもまちがえた問題に、その問題の正答率を出す（hubkit.js）。HUB.log と同じ sec・q・step */
  state.qr={1:"",2:""};
  try{ if(window.HUBKIT&&HUBKIT.qrate) state.qr={1:HUBKIT.qrate({sec:c.no+" "+c.title,q:SCQ(1),step:"判断"}),2:s.why?HUBKIT.qrate({sec:c.no+" "+c.title,q:SCQ(2),step:"理由"}):""}; }catch(e){}
  state.order1 = shuffle(s.choices.map((x,i)=>i));
  state.order2 = s.why ? shuffle(s.why.choices.map((x,i)=>i)) : [];
  render();
}
function rewind(){ state.answered=false; render(); }

function showRes(html){
  const r = document.getElementById("res");
  r.innerHTML = html;
  setTimeout(()=>r.scrollIntoView({behavior:"smooth",block:"start"}),80);
}
function lockChoices(idx, cls){
  document.querySelectorAll(".choice").forEach(b=>{ b.disabled=true; if(+b.dataset.idx===idx) b.classList.add(cls); });
  document.querySelectorAll(".mdot").forEach(b=>{ if(+b.dataset.idx===idx) b.classList.add(cls==="ok"?"ok":"ng"); });
}
function tally(ok, step, wrong, note){
  if(state.tallied[step]) return;
  state.tallied[step]=true;
  const {ci,si} = cur();
  if(state.review){ if(ok) rScore++; return; }
  state.total++;
  if(ok) state.score++;
  else state.missed.push({ci, si, step, wrong, note:note||""});
}

/* 書いてこたえる */
function norm(t){
  return (t||"").normalize("NFKC").replace(/[\s　「」『』()（）・、。,.!！?？]/g,"").replace(/[ァ-ヶ]/g,ch=>String.fromCharCode(ch.charCodeAt(0)-0x60)).replace(/[龍澤邊邉齋鷗濱廣澁德髙﨑廐廏]/g,c=>"竜沢辺辺斎鴎浜広渋徳高崎厩厩"["龍澤邊邉齋鷗濱廣澁德髙﨑廐廏".indexOf(c)]).replace(/尊皇/g,"尊王").replace(/らいちょう/g,"らいてう").replace(/雷鳥/g,"らいてう").replace(/(\p{sc=Han})[がゖけ](?=\p{sc=Han})/gu,"$1が");
}
function submitInput(){
  if(state.answered) return;
  const el = document.getElementById("ansIn"); if(!el) return;
  const v = el.value; const nv = norm(v);
  if(!nv){ document.getElementById("hint").innerHTML='<div class="hintbox">答えを入力してね</div>'; return; }
  const {s} = cur(); const step=state.step; const inp = stepInput(s, step);
  HUB.log({sec:cur().c.no+" "+cur().c.title, q:SCQ(step), step:step===1?"判断":"理由", ans:v, ok:inp.ans.some(a=>norm(a)===nv), correct:inp.ans[0], kind:"記述", mode:state.review?"復習":"本番", note:[(!inp.ans.some(a=>norm(a)===nv)&&inp.kana.some(k=>norm(k)===nv))?"読みは合っている（漢字で書けず）":"", hintNote(step)].filter(Boolean).join("・")});
  if(inp.ans.some(a=>norm(a)===nv)){
    state.answered=true; el.disabled=true;
    tally(true, step, v);
    if(step===1){
      showRes(`<div class="result good"><div class="head">⭐ 正解！「${inp.ans[0]}」</div><div>…でも、まだ終わりじゃない。つぎの質問が来るぞ！</div></div>
        <button class="btn main" onclick="toWhy()">つぎへ ▶</button>`);
    } else finishScene(true, `⭐ 正解！「${inp.ans[0]}」`);
    renderTop();
    return;
  }
  if(inp.kana.some(k=>norm(k)===nv)){
    document.getElementById("hint").innerHTML='<div class="hintbox">👀 読みはOK！こんどは<b>漢字</b>で書いてみよう</div>';
    return;
  }
  wrongInput(v);
}
function giveUp(){ if(state.answered) return; const {c,s}=cur(); HUB.log({sec:c.no+" "+c.title, q:SCQ(state.step), step:state.step===1?"判断":"理由", ans:"（わからない）", ok:false, correct:(stepInput(s,state.step)||{ans:[""]}).ans[0], kind:"記述", mode:state.review?"復習":"本番", note:hintNote(state.step)}); wrongInput(""); }
function wrongInput(v){
  state.answered=true;
  const {s}=cur(); const step=state.step;
  tally(false, step, v?v:"（わからない）", "");
  state.fb[step]=true;
  renderTop();
  if(!v){ state.answered=false; render(); return; }  /* わからない：すぐ選択肢を出す（2026-12-18 木野さん） */
  showRes(`<div class="result bad"><div class="head">${v?`💦 「${v}」はちがうみたい…`:"🤔 だいじょうぶ、ここから思い出そう"}</div><div>選択肢から選んで、再チャレンジ！</div></div>
    <button class="btn main" onclick="rewind()">🔁 選択肢から再チャレンジ</button>`);
}

/* 1段目：選ぶ */
function pick(idx){
  if(state.answered) return;
  if(selN(cur().s,1)>1) return toggleSel(idx);
  state.answered=true;
  const {s} = cur();
  const ch = s.choices[idx];
  HUB.log({sec:cur().c.no+" "+cur().c.title, q:SCQ(1), step:"判断", ans:ch.t, ok:!!ch.ok, correct:(s.choices.find(x=>x.ok)||{}).t, kind:"選択", mode:state.review?"復習":"本番", note:hintNote(1)});
  const first = !state.tallied[1];
  tally(!!ch.ok, 1, ch.t, ch.note);
  if(ch.ok){
    lockChoices(idx,"ok");
    const head = first ? (s.cq?"⭐ 正解！":"⭐ 名助言！") : "✅ こんどは正解！<span class='small'>（正答率に数えるのは1回目で当てたときだけ）</span>";
    if(!s.why){ renderTop(); finishScene(first, first ? (s.cq?"⭐ 正解！":"⭐ 名助言！") : "✅ こんどは正解！"); return; }
    showRes(`<div class="result good"><div class="head">${head}</div><div>…でも、まだ終わりじゃない。つぎの質問が来るぞ！</div></div>
      <button class="btn main" onclick="toWhy()">つぎへ ▶</button>`);
    renderTop();
  }else if(ch.back){
    /* 1段目が知識の問題（SC の cq）のときは、2段目と同じく手がかりで返す */
    lockChoices(idx,"ng"); state.tried1.push(idx); renderTop();
    showRes(`<div class="result bad"><div class="head">🤔 ${ch.back}</div>${ch.later?`<div class="later">📜 のちの話：${ch.later}</div>`:""}</div>
      <button class="btn main" onclick="rewind()">⏪ こたえなおす</button>`);
  }else{
    lockChoices(idx,"picked");
    renderTop();
    showRes(`<div class="ifbox"><div class="head">📜 あなたのこたえが採用された…</div><div>${ch.then}</div></div>
      <button class="btn main" onclick="reveal(${idx})">それで…どうなった？ ▶</button>`);
  }
}
function reveal(idx){
  const {s} = cur();
  const ch = s.choices[idx];
  state.tried1.push(idx);
  const end = String(ch.end||"").split("｜");
  const head = ch.end ? `<div class="head">💥 失敗！「${end[0]}」</div><div>${end[1]||""}</div>` : `<div class="head">💥 失敗！歴史はそうは進まなかった…</div>`;
  showRes(`<div class="result bad">${head}</div>
      <button class="btn main" onclick="rewind()">⏪ 時をまきもどして、こたえなおす</button>`);
}
function toWhy(){ state.step=2; state.answered=false; state.sel=[]; render(); }
function rewind2(){ state.sel=[]; rewind(); }

/* いくつかえらぶ問題（SC の cn・wn） */
function toggleSel(idx){
  const n=selN(cur().s,state.step); state.sel=state.sel||[];
  const k=state.sel.indexOf(idx);
  if(k>=0) state.sel.splice(k,1); else { if(state.sel.length>=n) return; state.sel.push(idx); }
  document.querySelectorAll(".choice").forEach(b=>b.classList.toggle("picked", state.sel.includes(+b.dataset.idx)));
  const r=document.getElementById("res");
  r.innerHTML = state.sel.length===n ? `<button class="btn main" onclick="submitSel()">この${n}つでこたえる ▶</button>` : `<div class="small" style="margin-top:10px">あと${n-state.sel.length}つえらんでね</div>`;
}
function submitSel(){
  if(state.answered) return;
  const {s} = cur(); const step=state.step; const n=selN(s,step); const sel=(state.sel||[]).slice();
  if(sel.length!==n) return;
  state.answered=true;
  const list=stepList(s,step); const wrong=sel.filter(i=>!list[i].ok);
  const ok=!wrong.length;
  const ans=sel.map(i=>list[i].t).join("・"), correct=list.filter(x=>x.ok).map(x=>x.t).join("・");
  HUB.log({sec:cur().c.no+" "+cur().c.title, q:SCQ(step), step:step===1?"判断":"理由", ans:ans, ok:ok, correct:correct, kind:"選択（"+n+"つ）", mode:state.review?"復習":"本番", note:hintNote(step)});
  const first = !state.tallied[step];
  tally(ok, step, ans, wrong.map(i=>list[i].note).filter(Boolean).join(" "));
  renderTop();
  document.querySelectorAll(".choice").forEach(b=>{ b.disabled=true; const i=+b.dataset.idx; if(sel.includes(i)){ b.classList.remove("picked"); b.classList.add(list[i].ok?(ok?"ok":"picked"):"ng"); } });
  if(ok){
    if(step===1 && s.why){ showRes(`<div class="result good"><div class="head">${first?"⭐ 正解！":"✅ こんどは正解！"}</div><div>…でも、まだ終わりじゃない。つぎの質問が来るぞ！</div></div><button class="btn main" onclick="toWhy()">つぎへ ▶</button>`); return; }
    finishScene(first, first ? "⭐ 見事！" : "✅ こんどは正解！"); return;
  }
  wrong.forEach(i=>(step===1?state.tried1:state.tried2).push(i));
  const right=n-wrong.length;
  showRes(`<div class="result bad">${wrong.map(i=>{const ch=list[i];return `<div class="head">🤔 「${ch.t}」…${ch.back||ch.then||""}</div>${ch.later?`<div class="later">📜 のちの話：${ch.later}</div>`:""}`}).join("")}
    ${right?`<div style="margin-top:8px;font-weight:700">えらんだうち、${right}つは合っているぞ。</div>`:""}</div>
    <button class="btn main" onclick="rewind2()">⏪ こたえなおす</button>`);
}

/* 2段目 */
function pickWhy(idx){
  if(state.answered) return;
  if(selN(cur().s,2)>1) return toggleSel(idx);
  state.answered=true;
  const {s} = cur();
  const ch = s.why.choices[idx];
  HUB.log({sec:cur().c.no+" "+cur().c.title, q:SCQ(2), step:"理由", ans:ch.t, ok:!!ch.ok, correct:(s.why.choices.find(x=>x.ok)||{}).t, kind:"選択", mode:state.review?"復習":"本番", note:hintNote(2)});
  const first = !state.tallied[2];
  tally(!!ch.ok, 2, ch.t, ch.note);
  renderTop();
  if(ch.ok){
    lockChoices(idx,"ok");
    finishScene(first, first ? "⭐ 見事！" : "✅ こんどは納得してもらえた！");
  }else{
    lockChoices(idx,"ng");
    state.tried2.push(idx);
    showRes(`<div class="result bad"><div class="head">🤔 ${ch.back}</div>${ch.later?`<div class="later">📜 のちの話：${ch.later}</div>`:""}</div>
      <button class="btn main" onclick="rewind()">⏪ こたえなおす</button>`);
  }
}
function finishScene(first, head){
  const {c,s} = cur();
  const isLast = state.review ? ri===retryList.length-1 : state.si===c.scenes.length-1;
  const next = state.review ? (isLast?"retryEnd()":"ri++;scene()") : (isLast?"chapterEnd()":"nextScene()");
  const label = state.review ? (isLast?"復習の結果へ":"次へ ▶") : (isLast?"この章のまとめへ":"次の場面へ ▶");
  showRes(`<div class="result good"><div class="head">${head}</div><div class="exp">${s.exp}</div><span class="key">🔑 ${s.key}</span></div>
    <button class="btn main" onclick="${next}">${label}</button>`);
}

function nextScene(){ state.si++; scene(); }

function chapterEnd(){
  state.mode="chapEnd";
  const c = CHAPTERS[state.ci];
  const got = state.score - state.chapStart;
  HUB.mark("章クリア",{sec:c.no+" "+c.title, note:"1回目で正解 "+got});
  state.chapScore[state.ci] = got;
  renderTop();
  const hasNext = state.pi < state.plan.length-1;
  const nextIdx = state.ci+1;
  app.innerHTML = `
  <div class="card">
    <div class="chap-band" style="background:${c.color}">
      <div class="no">${c.no} クリア！</div>
      <div class="ttl">${c.title}</div>
    </div>
    <div class="center"><div class="small" style="font-weight:800">この章の正答率</div><div style="font-size:30px;font-weight:900">${Math.round(got/chapQ(c)*100)}%</div><div class="small">1回目で正解 ${got} / ${chapQ(c)}問</div></div>
    <h3>🔑 この章のキーワード</h3>
    <div class="kw">${c.keywords.map(k=>`<span>${k}</span>`).join("")}</div>
    ${hasNext
      ? `<button class="btn main" onclick="nextChapter()">次の時代へ ▶</button><button class="btn sub" onclick="finalScreen()">ここまでの結果を見る</button>`
      : `<button class="btn main" onclick="finalScreen()">結果を見る 🏆</button>
         ${state.plan.length===1 && nextIdx<CHAPTERS.length ? `<button class="btn sub" onclick="startGame([${nextIdx}])">続けて${CHAPTERS[nextIdx].no}「${CHAPTERS[nextIdx].title}」へ ▶</button>`:""}`}
  </div>`;
  toTop();
}

function nextChapter(){ state.pi++; state.ci = state.plan[state.pi]; chapterIntro(); }

function summaryTable(){ return typeof SUMMARY==="function"?SUMMARY():""; }

function finalScreen(){
  state.mode="final";
  renderTop();
  const pct = state.total ? Math.round(state.score/state.total*100) : 0;
  const r = RANKS.find(x=>pct>=x.min);
  const played = Object.keys(state.chapScore).map(Number);
  app.innerHTML = `
  <div class="card center">
    <div class="big-emoji">${r.face}</div>
    <div class="small" style="font-weight:700">あなたの相談役ランク</div>
    <div class="rank">${r.name}</div>
    <div class="scorebig">${state.score}<span style="font-size:24px"> / ${state.total}</span></div>
    <p style="font-weight:700">${r.msg}</p>
    <div class="chap-list" style="text-align:left">
      ${played.map(i=>{const c=CHAPTERS[i];const g=state.chapScore[i];return `<div><i style="background:${c.color}"></i>${c.title}<span style="margin-left:auto;font-weight:800">${Math.round(g/chapQ(c)*100)}%</span></div>`}).join("")}
    </div>
  </div>
  ${state.missed.length?`
  <div class="card" style="margin-top:18px">
    <h2>🔁 復習リスト（${state.missed.length}問）</h2>
    ${state.missed.map(m=>{const c=CHAPTERS[m.ci], s=c.scenes[m.si]; const list = m.step===1?s.choices:s.why.choices; const ok=list.find(x=>x.ok); const q = m.step===1 ? s.text.replace(/<br>/g," ")+"<br>→ "+s.q : s.why.q;
      return `<div class="miss"><div class="t">${c.no} ${c.title}・${s.year}・${m.step===1?"助言":"なぜ？"}</div><div style="font-weight:700">${q}</div><div class="small">あなたの答え：${m.wrong}</div><div class="ans">正解：${ok.t}</div>${m.note?`<div class="small" style="color:#5a3a33">${m.note}</div>`:""}</div>`}).join("")}
  </div>`:`<div class="card center" style="margin-top:18px"><h2>🎉 パーフェクト！</h2><p>選択肢の順番は毎回変わるので、もう一度やっても力だめしになるよ。</p></div>`}
  ${summaryTable()}
  ${state.missed.length?`<button class="btn main" onclick="retryMissed()">まちがえた場面だけ挑戦する</button>`:""}
  <button class="btn ${state.missed.length?"sub":"main"}" onclick="titleScreen()">タイトルにもどる</button>`;
  toTop();
}

/* まちがえた場面だけ再挑戦 */
let retryList = [], ri = 0, rScore = 0;
function retryMissed(){
  retryList = []; state.missed.forEach(m=>{ if(!retryList.some(r=>r.ci===m.ci&&r.si===m.si)) retryList.push({ci:m.ci, si:m.si}); });
  ri = 0; rScore = 0; state.review = true;
  scene();
}
function retryEnd(){
  topEl.innerHTML = `<span class="pill">🔁 復習モード</span>`; pfill.style.width="100%";
  app.innerHTML = `
  <div class="card center">
    <div class="big-emoji">${rScore===RQ()?"🎉":"💪"}</div>
    <h2>復習 1回目で正解 ${rScore} / ${RQ()}問</h2>
    <p style="font-weight:700">${rScore===RQ()?"苦手を全部つぶせた！":"あと少し。もう一度チャレンジしてみよう。"}</p>
    <button class="btn main" onclick="titleScreen()">タイトルにもどる</button>
  </div>`;
}

titleScreen();
if(window.CATS) CATS.auto(CHAPTERS.map(c=>c.title), startGame);
