/* tools/build_play.py が作る（もとはゲーム館の drills/template.html）。直接直さない */
const APP = window.APP_DATA;

/* 分野ごとに分ける：?cat= の分野のステージだけにする。cat がなければ分野をえらぶ画面 */
const DRILL_CAT=(function(){
  let c=""; try{c=new URLSearchParams(location.search).get("cat")||"";}catch(e){}
  if(!window.CATS) return "";
  const f=DRILL_FILE;
  const keep=APP.stages.filter(s=>CATS.catOf(f,s.name)===c);
  if(!c||!keep.length) return "";
  const ci=CATS.info(c); APP.stages=keep; APP.id+="-"+c; APP.icon=ci.icon;
  APP.title=APP.title.replace("分野別ドリル",ci.name+"ドリル"); document.title=APP.title;
  APP.sub=APP.sub.replace(/<br>.*$/,"")+"<br>"+ci.name+"の問題を練習しよう";
  return c;
})();
function drillPick(){
  S=null; header();
  const f=DRILL_FILE;
  const cs=[]; APP.stages.forEach(s=>{const c=CATS.catOf(f,s.name); if(c&&!cs.includes(c)) cs.push(c);});
  app.innerHTML=`<div class="card center"><div class="big">📝</div><h1>${APP.title.replace(" 分野別ドリル","")}のドリル</h1>
    <p class="lead">練習する分野をえらぼう</p>
    ${cs.map(c=>{const ci=CATS.info(c);return `<a class="stagebtn" style="text-decoration:none;color:inherit" href="?era=${ERA}&cat=${c}"><span class="ic">${ci.icon}</span><span>${ci.name}ドリル</span><span class="st">${earnBadge(APP.stages.filter(s=>CATS.catOf(f,s.name)===c))}</span></a>`;}).join("")}</div>`;
}



const ICON={map:"🗾",sort:"🗂",match:"🔗",order:"⏳",pick:"🔍",type:"✍️",flow:"➡️",tf:"⭕"};
const KIND={map:"地図でさがせ",sort:"仕分け",match:"ペア合わせ",order:"ならべかえ",pick:"さがせ！",type:"書いてこたえる",flow:"流れをつなげ",tf:"正誤問題"};
const MK=["ア","イ","ウ","エ","オ"];
const app=document.getElementById("app"), topEl=document.getElementById("top"), pbar=document.getElementById("pbar"), pfill=document.getElementById("pfill");
let G={best:{}}, S=null;
try{const b=JSON.parse(localStorage.getItem("best_"+APP.id)||"{}");G.best=b;}catch(e){}
function saveBest(){try{localStorage.setItem("best_"+APP.id,JSON.stringify(G.best));}catch(e){}}
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function toTop(){window.scrollTo({top:0,behavior:"smooth"});}
function norm(t){return (t||"").normalize("NFKC").replace(/([一二三四五六七八九十])[箇個ヵヶケかカ]条/g,"$1か条").replace(/大坂/g,"大阪").replace(/羽柴秀吉/g,"豊臣秀吉").replace(/厩戸(王|皇子)/g,"聖徳太子").replace(/[\s　「」『』()（）・、。,.!！?？]/g,"").replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x60)).replace(/[龍澤邊邉齋鷗濱廣澁德髙﨑廐廏]/g,c=>"竜沢辺辺斎鴎浜広渋徳高崎厩厩"["龍澤邊邉齋鷗濱廣澁德髙﨑廐廏".indexOf(c)]).replace(/尊皇/g,"尊王").replace(/らいちょう/g,"らいてう").replace(/雷鳥/g,"らいてう").replace(/(\p{sc=Han})[がゖけ](?=\p{sc=Han})/gu,"$1が").replace(/焼き?[討打]ち/g,"焼打ち").replace(/はしばひでよし/g,"とよとみひでよし").replace(/うまやど(おう|のおうじ|のみこ)/g,"しょうとくたいし");}
function esc(t){return t;}
function isSub(a,b){let i=0;for(const ch of b){if(ch===[...a][i])i++;}return i===[...a].length;}
function hit(list,nv){return (list||[]).some(a=>{const na=norm(a);const L=[...na].length,M=[...nv].length;return na===nv||(L>=3&&isSub(na,nv)&&M<=L+4)||(L===2&&nv.startsWith(na)&&M<=L+3);});}

/* 一度でもまちがえた問題に、その問題の正答率を出す（hubkit.js）。HUB.log と同じ sec・q・step をわたす */
function QR(st,q,step,mini){ try{ return window.HUBKIT&&HUBKIT.qrate?HUBKIT.qrate({game:st._game,sec:st._sec||st.name,q:q,step:step,mini:mini}):""; }catch(e){ return ""; } }
/* 稼げる問題の目印（hubkit.js の earnBadge）：ステージの問題ごとの記録の key（HUB.log と同じ「ゲーム|ステージ|問題|段階」） */
const GAME_ID=APP.id;
function stageKeys(st){
  const hs=t=>{const d=document.createElement("div");d.innerHTML=String(t==null?"":t);return (d.textContent||"").replace(/\s+/g," ").trim().slice(0,400);};
  const K=(q,step)=>[st._game||GAME_ID,hs(st._sec||st.name),hs(q),step||""].join("|");
  if(st.type==="sort") return st.items.map(it=>[K((st.ask||"どのグループ？")+"："+(it[0]||it[4]))]);
  if(st.type==="match") return st.pairs.map(it=>[K(it[0])]);
  if(st.type==="order") return st.items.map((x,i)=>[K((st.ask||"古い順")+"："+(i+1)+"番目")]);
  if(st.type==="map") return st.qs.map(q=>[K(q.q)]);
  if(st.type==="pick") return st.qs.map(q=>[K(pickQ(st,q))]);
  if(st.type==="flow") return st.qs.map(q=>q.items.map((x,n)=>K("流れ「"+q.items.join("→")+"」の"+(n+1)+"番目")));
  if(st.type==="type") return st.qs.map(q=>[K(TQ(st,q),"記述")]);
  if(st.type==="tf") return st.qs.map(q=>[K(q.q+"（"+q.opts.slice().sort().join("／").slice(0,160)+"）")]);
  return [];
}
function earnBadge(stages,long){ try{ return window.HUBKIT&&HUBKIT.earnBadge?HUBKIT.earnBadge([].concat(...stages.map(stageKeys)),long):""; }catch(e){ return ""; } }
function header(){
  if(!S){topEl.innerHTML=`<a class="home" href="index.html" title="時代・分野えらびにもどる" aria-label="時代・分野えらびにもどる" style="text-decoration:none;display:flex;align-items:center;justify-content:center">↩️</a><a class="pill" href="index.html" style="flex:1;text-decoration:none;color:inherit">時代・分野えらびにもどる</a>`;pbar.style.display="none";return;}
  const st=APP.stages[S.si];
  topEl.innerHTML=`<button class="home" onclick="goTitle()" title="ステージ一覧にもどる" aria-label="ステージ一覧にもどる">↩️</button><span class="pill" style="flex:1">${ICON[st.type]} ${st.name}</span>`;
  pbar.style.display="block"; pfill.style.width=(S.done/S.count*100)+"%";
}

/* ---------- タイトル ---------- */
function goTitle(){
  S=null; header();
  app.innerHTML=`<div class="card center">
    <div class="big">${APP.icon}</div>
    <h1>${APP.title}</h1>
    <p class="lead">${APP.sub}</p>
    <div class="host" style="text-align:left"><div class="f">${APP.host.face}</div><div class="b"><b>${APP.host.name}</b><br>${APP.host.say}</div></div>
    <button class="btn main" onclick="startRun(APP.stages.map((s,i)=>i))">全ステージに挑戦（${APP.stages.length}ステージ）</button>
    ${earnBadge(APP.stages)?`<div class="small" style="margin-top:6px">${earnBadge(APP.stages)}　<span style="opacity:.8">きょう、1回目で正解するとコインがもらえる問題の数</span></div>`:""}
    <div style="text-align:left;margin-top:16px;font-weight:800">📚 ステージをえらぶ</div>
    ${APP.stages.map((s,i)=>`<button class="stagebtn" onclick="startRun([${i}])"><span class="ic">${ICON[s.type]}</span><span><span class="small">${KIND[s.type]}</span><br>${s.name}</span><span class="st">${G.best[i]!=null?"ベスト "+G.best[i]+"%":""}${earnBadge([s])?"<br>"+earnBadge([s]):""}</span></button>`).join("")}
    <p class="small" style="margin-top:14px">1回目で正解した問題の割合が「正答率」だよ。まちがえたところは最後にまとめて復習できるよ。</p>
    ${APP.credits?`<details class="credits"><summary>🖼 画像の出典</summary><ul>${APP.credits.map(c=>`<li>${c}</li>`).join("")}</ul></details>`:""}
  </div>`;
}

/* ---------- 進行 ---------- */
const MAPS=Object.assign({},window.MAPS||{});  /* maps.js（tools/mkmap.py が書く） */

/* ===== 地図でさがせ（map） ===== */
/* ヒント：1つずつ開く。ヒント3は答えの名前なので、見たら「わからない」と同じあつかい */
function hintBox(q){
  if(!q.hints||!q.hints.length) return "";
  return `<div class="mhint" id="mhint"></div><button class="btn sub mhbtn" id="mhbtn" onclick="mHint()">💡 ヒントを見る（あと${q.hints.length}つ）</button>`;
}
function mHint(){
  const st=APP.stages[S.si], q=st.qs[S.mq[S.qk]]; if(S.mdone||!q.hints||S.mh>=q.hints.length) return;
  S.mh++; const last=S.mh===q.hints.length;
  document.getElementById("mhint").insertAdjacentHTML("beforeend",`<div class="mh">💡 ヒント${S.mh}：${q.hints[S.mh-1]}</div>`);
  const b=document.getElementById("mhbtn");
  if(last){ b.remove(); HUB.log({sec:st.name, q:q.q, ans:"（ヒント"+S.mh+"を見た）", ok:false, correct:q.pref||q.ans.map(a=>MAPS[q.v].pts[a][2]).join("・"), kind:"地図"}); }
  else b.textContent=S.mh===q.hints.length-1?"💡 最後のヒント（答えの名前）を見る":`💡 次のヒントを見る（あと${q.hints.length-S.mh}つ）`;
}
/* 正答率：ヒント1〜2を見ても1回目で当てれば正解。最後のヒント（答え）を見た・まちがえたあとは数えない */
function mapStar(rec){
  const hb=document.getElementById("mhbtn"); hb&&hb.remove();
  const p=(S.mmiss||0)+(S.mh>=3?1:0);
  if(p===0) mark(true); else if(p===1) half(rec); else mark(false,rec);
}
/* 都道府県をタップするタイプ（近畿・関東・九州のこまかい場所は、都道府県が分かればOK） */
function drawPref(st,q,M,B){
  app.innerHTML=`<div class="card">
    <div class="small">${S.qk+1} / ${st.qs.length}　${M.title||B.title||""}</div>
    <div class="q">${q.q}</div>${S.mqr}
    ${hintBox(q)}
    <div class="mapbox pfmap"><svg viewBox="0 0 ${B.w} ${B.h}" xmlns="http://www.w3.org/2000/svg" onclick="pTap(event)">${B.svg}<g id="pflab"></g></svg></div>
    <div id="fb"><div class="small center">都道府県をタップしよう</div></div>
  </div>`;
}
function pLab(B,n,cls){ const c=B.cx[n]; if(!c) return; const g=document.getElementById("pflab"); g.insertAdjacentHTML("beforeend",`<text x="${c[0]}" y="${c[1]}" text-anchor="middle" class="mlab show ${cls}">${n}</text>`); }
function pTap(ev){
  const p=ev.target.closest&&ev.target.closest(".pf"); if(!p||S.mdone) return;
  const st=APP.stages[S.si], q=st.qs[S.mq[S.qk]], M=MAPS[q.v], B=MAPS[M.base], n=p.dataset.n;
  if(S.mwrong[n]) return;
  const ok=n===q.pref;
  HUB.log({sec:st.name, q:q.q, ans:n, ok, correct:q.pref, kind:"地図", note:S.mh?"ヒント"+S.mh+"まで見た":""});
  if(ok){
    S.mdone=true; mapStar({si:S.si,q:q.q,a:q.pref+(q.exp?"<br><span class='small'>"+q.exp+"</span>":"")}); stepDone();
    p.classList.add("ok"); pLab(B,n,"ok");
    const last=S.qk===st.qs.length-1;
    document.getElementById("fb").innerHTML=`<div class="fb good">⭕ 正解！「${n}」<div class="n">${q.exp||""}</div></div>
      <button class="btn main" onclick="${last?"stageEnd()":"S.qk++;drawMap(APP.stages[S.si])"}">${last?"ステージ結果へ ▶":"次へ ▶"}</button>`;
    setTimeout(()=>{const f=document.getElementById("fb");f&&f.scrollIntoView({behavior:"smooth",block:"center"});},60);
  }else{
    S.mwrong[n]=1; S.mmiss=(S.mmiss||0)+1; p.classList.add("ng"); pLab(B,n,"ng");
    document.getElementById("fb").innerHTML=`<div class="fb bad">❌ そこは「${n}」。もう一度さがしてみよう！</div>`;
  }
}
function playMap(st){
  /* 地図ごとにまとめて、地図の中では順番をまぜる */
  const vs=[]; st.qs.forEach(q=>{ if(!vs.includes(q.v)) vs.push(q.v); });
  S.mq=[].concat(...vs.map(v=>shuffle(st.qs.map((x,i)=>i).filter(i=>st.qs[i].v===v)))); S.qk=0; drawMap(st);
}
function drawMap(st){
  const q=st.qs[S.mq[S.qk]], M=MAPS[q.v], B=M.base?MAPS[M.base]:M; S.mmiss=false; S.mdone=false; S.mwrong={}; S.mh=0; S.mqr=QR(st,q.q);
  if(B.mode==="pref") return drawPref(st,q,M,B);
  const ME=(window.mapEntries?mapEntries(q,M):Object.entries(M.pts));
  const dots=ME.map(([id,p])=>`<g class="mdot" id="md_${id}" onclick="mTap('${id}')"><circle cx="${p[0]}" cy="${p[1]}" r="34" class="hit"/><circle cx="${p[0]}" cy="${p[1]}" r="15" class="dot"/></g>`).join("")
    +ME.map(([id,p])=>`<text id="ml_${id}" x="${p[0]+(p[3]==="end"?-22:22)}" y="${p[1]+8}" text-anchor="${p[3]}" class="mlab">${p[2]}</text>`).join("");
  app.innerHTML=`<div class="card">
    <div class="small">${S.qk+1} / ${st.qs.length}　${M.title||B.title||""}</div>
    <div class="q">${q.q}</div>${S.mqr}
    ${hintBox(q)}
    <div class="mapbox"><svg viewBox="0 0 ${B.w} ${B.h}" xmlns="http://www.w3.org/2000/svg">${B.svg}${dots}</svg></div>
    <div id="fb"><div class="small center">●をタップしよう</div></div>
  </div>`;
}
function mTap(id){
  if(S.mdone||S.mwrong[id]) return;
  const st=APP.stages[S.si], q=st.qs[S.mq[S.qk]], M=MAPS[q.v];
  const ok=q.ans.includes(id), name=M.pts[id][2], cname=q.ans.map(a=>M.pts[a][2]).join("・");
  HUB.log({sec:st.name, q:q.q, ans:name, ok, correct:cname, kind:"地図", note:S.mh?"ヒント"+S.mh+"まで見た":""});
  const g=document.getElementById("md_"+id);
  if(ok){
    S.mdone=true;
    const mrec={si:S.si,q:q.q,a:cname+(q.exp?"<br><span class='small'>"+q.exp+"</span>":"")};
    mapStar(mrec);
    stepDone();
    g.classList.add("ok"); document.getElementById("ml_"+id).classList.add("ok","show");
    const last=S.qk===st.qs.length-1;
    document.getElementById("fb").innerHTML=`<div class="fb good">⭕ 正解！「${name}」<div class="n">${q.exp||""}</div></div>
      <button class="btn main" onclick="${last?"stageEnd()":"S.qk++;drawMap(APP.stages[S.si])"}">${last?"ステージ結果へ ▶":"次へ ▶"}</button>`;
    setTimeout(()=>{const f=document.getElementById("fb");f&&f.scrollIntoView({behavior:"smooth",block:"center"});},60);
  }else{
    S.mwrong[id]=1;
    S.mmiss=(S.mmiss||0)+1;
    g.classList.add("ng"); document.getElementById("ml_"+id).classList.add("ng","show");
    document.getElementById("fb").innerHTML=`<div class="fb bad">❌ そこは「${name}」。もう一度さがしてみよう！</div>`;
  }
}

function countOf(st){
  if(st.type==="sort") return st.items.length;
  if(st.type==="match") return st.pairs.length;
  if(st.type==="order") return st.items.length;
  return st.qs.length;
}
function startRun(plan){
  S={plan,pi:0,si:plan[0],score:0,total:0,miss:[],stageScore:{},done:0,count:0};
  stageIntro();
}
function stageIntro(){
  const st=APP.stages[S.si];
  S.count=countOf(st); S.done=0; S.stStart=S.score; S.stTotal=S.total;
  header();
  app.innerHTML=`<div class="card">
    <div class="band"><div class="k">ステージ ${S.pi+1} / ${S.plan.length}　${ICON[st.type]} ${KIND[st.type]}</div><div class="t">${st.name}</div></div>
    <div class="host"><div class="f">${APP.host.face}</div><div class="b">${st.intro}</div></div>
    <p class="small">${HOW[st.type]||""}</p>
    <p class="small">🎯 ${STARRULE[st.type]||STARRULE._}</p>
    <button class="btn main" onclick="play()">スタート！</button>
  </div>`;
  toTop();
}
const STARRULE={map:"ヒントを見ても、1回目で当てれば正解に数えるよ。最後のヒント（答えの名前）を見たときは数えないよ。",type:"1回目に漢字で書けたら正解に数えるよ。ひらがなだけ・ヒント追加・4択で当てたときは数えないよ。",_:"1回目で正解した問題の割合が正答率になるよ。まちがえても、えらび直してたしかめよう。"};
const HOW={
  sort:"出てくる言葉を、正しいグループのボタンに入れよう。まちがえたら、もう一度！",
  match:"左をタップしてから、右のペアをタップしよう。",
  order:"古いものから順番にタップしよう。",
  pick:"正しいものを1つえらぼう。",
  flow:"3つのできごとを、起きた順（原因→結果）にタップしよう。",
  type:"答えを打ちこもう。ひらがなで読みが合っていたら『漢字で！』と教えてくれるよ。わからなければ4択にできる。"
};
function half(missRec){ S.total++; if(missRec) S.miss.push(missRec); header(); }
function mark(ok, missRec){
  S.total++; if(ok) S.score++; else if(missRec) S.miss.push(missRec);
  header();
}
function stepDone(){ S.done++; header(); }
function stageEnd(){
  const st=APP.stages[S.si];
  const got=S.score-S.stStart, tot=S.total-S.stTotal;
  const pct=tot?Math.round(got/tot*100):0;
  HUB.mark("ステージクリア",{sec:st.name, note:"1回目で正解 "+got+"/"+tot});
  if(G.best[S.si]==null||pct>G.best[S.si]){G.best[S.si]=pct;saveBest();}
  const last=S.pi===S.plan.length-1;
  app.innerHTML=`<div class="card center">
    <div class="band" style="text-align:left"><div class="k">ステージクリア！</div><div class="t">${st.name}</div></div>
    <div class="small" style="font-weight:800">正答率</div><div class="score">${pct}<span style="font-size:22px">%</span></div><div class="small">1回目で正解 ${got} / ${tot}問</div>
    <div style="font-weight:800">${pct>=90?"🎉 かんぺき！":pct>=70?"👍 いい調子！":"💪 もう一回やると、もっとのびる！"}</div>
    ${st.summary?`<div class="exp" style="text-align:left">${st.summary}</div>`:""}
    ${!last?`<button class="btn main" onclick="S.pi++;S.si=S.plan[S.pi];stageIntro()">次のステージへ ▶</button>`:(S.si<APP.stages.length-1?`<button class="btn main" onclick="S.plan.push(${S.si+1});S.pi++;S.si=${S.si+1};stageIntro()">次のステージ「${APP.stages[S.si+1].name}」へ ▶${earnBadge([APP.stages[S.si+1]])?"<br>"+earnBadge([APP.stages[S.si+1]]):""}</button>`:"")}
    <button class="btn sub" onclick="finalScreen()">ここで結果を見る 🏆</button>
    <button class="btn sub" onclick="startRun([${S.si}])">このステージをもう一度${earnBadge([st],1)?" "+earnBadge([st],1):""}</button>
    <button class="btn sub" onclick="goTitle()">↩️ ステージ一覧にもどる</button>
  </div>`;
  toTop();
}
function finalScreen(){
  const pct=S.total?Math.round(S.score/S.total*100):0;
  const r=APP.ranks.find(x=>pct>=x.min);
  const missStages=[...new Set(S.miss.map(m=>m.si))];
  pbar.style.display="none";
  topEl.innerHTML=`<button class="home" onclick="goTitle()" title="ステージ一覧にもどる" aria-label="ステージ一覧にもどる">↩️</button><span class="pill" style="flex:1">🏆 結果発表</span><span class="pill">🎯 正答率 ${S.total?Math.round(S.score/S.total*100):0}%</span>`;
  app.innerHTML=`<div class="card center">
    <div class="big">${r.face}</div>
    <div class="small" style="font-weight:700">あなたの称号</div>
    <div class="rank">${r.name}</div>
    <div class="small" style="font-weight:800">正答率</div><div class="score">${pct}<span style="font-size:22px">%</span></div><div class="small">1回目で正解 ${S.score} / ${S.total}問</div>
    <p style="font-weight:700">${r.msg}</p>
  </div>
  ${S.miss.length?`<div class="card" style="margin-top:16px"><h2>🔁 まちがえたところ（${S.miss.length}）</h2>
    ${S.miss.map(m=>`<div class="miss"><span class="small">${APP.stages[m.si].name}</span><br>${m.q}<br>→ <b>${m.a}</b></div>`).join("")}
    </div>`:`<div class="card center" style="margin-top:16px"><h2>🎉 ノーミス！</h2></div>`}
  ${missStages.length?`<button class="btn main" onclick="startRun(${JSON.stringify(missStages)})">まちがえたステージだけもう一度</button>`:""}
  <button class="btn ${missStages.length?"sub":"main"}" onclick="goTitle()">タイトルにもどる</button>`;
  toTop();
}
function play(){ const st=APP.stages[S.si]; ({map:playMap,sort:playSort,match:playMatch,order:playOrder,pick:playPick,type:playType,flow:playFlow,tf:window.playTf})[st.type](st); toTop(); }

/* ---------- 画像 ---------- */
function pic(src,cap){ return src?`<div class="pic"><img src="${IMG(src)}" alt="" onclick="zoom(this.src)"><div class="zm">${cap?cap+"　":""}🔍タップで拡大</div></div>`:""; }
function zoom(src){ let lb=document.getElementById("lb"); if(!lb){lb=document.createElement("div");lb.id="lb";lb.onclick=()=>lb.style.display="none";document.body.appendChild(lb);} lb.innerHTML=`<img src="${src}">`; lb.style.display="flex"; }

/* ---------- 仕分け ---------- */
function playSort(st){
  S.sq=shuffle(st.items.map((x,i)=>i)); S.sk=0; S.placed=st.bins.map(()=>[]); S.sqrK=-1; S.miss1=false; S.sh=0; S.boK=-1;
  drawSort(st);
}
function drawSort(st,fb){
  const it=st.items[S.sq[S.sk]];
  if(S.sqrK!==S.sk){ S.sqrK=S.sk; S.sqr=QR(st,(st.ask||"どのグループ？")+"："+(it[0]||it[4])); }
  app.innerHTML=`<div class="card">
    <div class="small">${S.sk+1} / ${st.items.length}　${st.ask||"どのグループ？"}</div>${S.sqr}
    ${it[4]?`<div class="itemcard withpic" id="ic"><img src="${IMG(it[4])}" alt="" onclick="zoom(this.src)"><span class="small">🔍タップで拡大</span></div>`:`<div class="itemcard" id="ic">${it[0]}</div>`}
    ${it[3]&&it[3].length?`<div class="shint" id="sh">${sHintHTML(it)}</div>`:""}
    <div class="bins ${st.bins.length===3?"n3":""}">${(!st.shuffleBins?st.bins.map((b,i)=>i):(S.boK===S.sk&&S.bo?S.bo:(S.boK=S.sk,S.bo=shuffle(st.bins.map((b,i)=>i))))).map(i=>`<button class="bin" id="bin${i}" onclick="sortPick(${i})">${st.bins[i]}</button>`).join("")}</div>
    <div id="fb">${fb||""}</div>
    <div class="binlist">${st.bins.map((b,i)=>`<div><b>${b}</b>${S.placed[i].join("・")||"<span class='small'>（まだなし）</span>"}</div>`).join("")}</div>
  </div>`;
}
function sHintHTML(it){
  const h=it[3], n=S.sh||0;
  return (n?`<ul class="hints">${h.slice(0,n).map((x,k)=>`<li><span class="hn">ヒント${k+1}</span>${x}</li>`).join("")}</ul>`:"")+
    (n<h.length?`<button class="btn sub" onclick="sHint()">ヒント💡（のこり${h.length-n}）</button>`:"");
}
function sHint(){ const st=APP.stages[S.si]; const it=st.items[S.sq[S.sk]]; S.sh=(S.sh||0)+1; document.getElementById("sh").innerHTML=sHintHTML(it); }
function sortPick(b){
  const st=APP.stages[S.si]; const it=st.items[S.sq[S.sk]];
  HUB.log({sec:st.name, q:(st.ask||"どのグループ？")+"："+(it[0]||it[4]), ans:st.bins[b], ok:b===it[1], correct:st.bins[it[1]], kind:"仕分け"});
  if(b===it[1]){
    if(!S.miss1) mark(true);
    S.placed[b].push(it[0]); S.sk++; S.miss1=false; S.sh=0; stepDone();
    const fb=`<div class="fb good">⭕ ${it[4]?`<img src="${IMG(it[4])}" style="height:48px;vertical-align:middle;border-radius:4px;margin-right:6px">`:""}${it[0]} → ${st.bins[b]}${it[2]?`<div class="n">${it[2]}</div>`:""}</div>`;
    if(S.sk>=st.items.length){ drawSortDone(st,fb); return; }
    drawSort(st,fb);
  }else{
    if(!S.miss1){ mark(false,{si:S.si,q:it[0],a:st.bins[it[1]]}); S.miss1=true; }
    const btn=document.getElementById("bin"+b); btn.classList.add("ng","shake");
    document.getElementById("fb").innerHTML=`<div class="fb bad">❌ 「${st.bins[b]}」ではないよ。もう一度！${st.binHint&&st.binHint[b]?`<div class="n">${st.binHint[b]}</div>`:""}</div>`;
  }
}
function drawSortDone(st,fb){
  app.innerHTML=`<div class="card">${fb}
    <div class="binlist">${st.bins.map((b,i)=>`<div><b>${b}</b>${S.placed[i].join("・")}</div>`).join("")}</div>
    <button class="btn main" onclick="stageEnd()">ステージ結果へ ▶</button></div>`;
}

/* ---------- ペア合わせ ---------- */
function playMatch(st){
  S.L=shuffle(st.pairs.map((p,i)=>i)); S.R=shuffle(st.pairs.map((p,i)=>i)); S.sel=null; S.mdone=[]; S.mmiss={}; S.mqrs=st.pairs.map(p=>QR(st,p[0],"",1));
  drawMatch(st);
}
function drawMatch(st,fb){
  app.innerHTML=`<div class="card">
    <div class="small">${st.ask||"ペアになるものをつなごう"}（${S.mdone.length} / ${st.pairs.length}）</div>
    <div class="mcols" style="margin-top:8px">
      <div>${S.L.map(i=>`<button class="mc ${S.mdone.includes(i)?"done":""} ${S.sel===i?"sel":""}" style="${S.mdone.includes(i)?`background:${PC[S.mdone.indexOf(i)%PC.length]}`:""}" ${S.mdone.includes(i)?"disabled":""} onclick="mL(${i})">${st.pairs[i][0]}${S.mdone.includes(i)?"":S.mqrs[i]}</button>`).join("")}</div>
      <div>${S.R.map(i=>`<button class="mc ${S.mdone.includes(i)?"done":""}" id="mr${i}" style="${S.mdone.includes(i)?`background:${PC[S.mdone.indexOf(i)%PC.length]}`:""}" ${S.mdone.includes(i)?"disabled":""} onclick="mR(${i})">${st.pairs[i][1]}</button>`).join("")}</div>
    </div>
    <div id="fb">${fb||""}</div>
  </div>`;
}
const PC=["#dff1e6","#e3ecfa","#fbecd2","#f5e1ee","#e8e4f7","#e0f3f2","#f9e3de"];
function mL(i){ S.sel=i; drawMatch(APP.stages[S.si]); }
function mR(j){
  const st=APP.stages[S.si];
  if(S.sel==null){ document.getElementById("fb").innerHTML=`<div class="fb bad">先に左側をタップしてね</div>`; return; }
  const i=S.sel;
  HUB.log({sec:st.name, q:st.pairs[i][0], ans:st.pairs[j][1], ok:i===j, correct:st.pairs[i][1], kind:"ペア"});
  if(i===j){
    if(!S.mmiss[i]) mark(true);
    S.mdone.push(i); S.sel=null; stepDone();
    const fb=`<div class="fb good">⭕ ${st.pairs[i][0]} ＝ ${st.pairs[i][1]}${st.pairs[i][2]?`<div class="n">${st.pairs[i][2]}</div>`:""}</div>`;
    if(S.mdone.length===st.pairs.length){ try{ if(window.BUDDY&&BUDDY.pairDone) BUDDY.pairDone(st.pairs.map(p=>p[0]),!Object.keys(S.mmiss).length); }catch(e){} app.innerHTML=`<div class="card">${fb}<div class="exp">${st.pairs.map(p=>`・${p[0]} ＝ ${p[1]}`).join("<br>")}</div><button class="btn main" onclick="stageEnd()">ステージ結果へ ▶</button></div>`; return; }
    drawMatch(st,fb);
  }else{
    if(!S.mmiss[i]){ S.mmiss[i]=1; mark(false,{si:S.si,q:st.pairs[i][0],a:st.pairs[i][1]}); }
    const el=document.getElementById("mr"+j); el.classList.add("ng","shake");
    document.getElementById("fb").innerHTML=`<div class="fb bad">❌ 「${st.pairs[i][0]}」と「${st.pairs[j][1]}」はペアじゃないよ</div>`;
    setTimeout(()=>{el.classList.remove("ng","shake");},500);
  }
}

/* ---------- ならべかえ ---------- */
function playOrder(st){ S.os=shuffle(st.items.map((x,i)=>i)); S.on=0; S.omiss={}; S.oqr=st.items.map((x,i)=>QR(st,(st.ask||"古い順")+"："+(i+1)+"番目")); drawOrder(st); }
function drawOrder(st,fb){
  app.innerHTML=`<div class="card">
    <div class="small">${st.ask||"古い順にタップしよう"}</div>
    <ol class="ordlist">${st.items.map((it,i)=>i<S.on?`<li><span class="y">${it[1]}</span>${it[0]}</li>`:(i===S.on?`<li class="empty">${i+1}番目は…？ ${S.oqr[i]}</li>`:"")).join("")}</ol>
    ${S.os.filter(i=>i>=S.on).map(i=>`<button class="opt" id="o${i}" onclick="oPick(${i})"><span>${st.items[i][0]}</span></button>`).join("")}
    <div id="fb">${fb||""}</div>
  </div>`;
}
function oPick(i){
  const st=APP.stages[S.si];
  HUB.log({sec:st.name, q:(st.ask||"古い順")+"："+(S.on+1)+"番目", ans:st.items[i][0], ok:i===S.on, correct:st.items[S.on][0], kind:"ならべかえ"});
  if(i===S.on){
    if(!S.omiss[i]) mark(true);
    S.on++; stepDone();
    if(S.on>=st.items.length){ app.innerHTML=`<div class="card"><div class="fb good">⭕ ならべかえ完成！</div><ol class="ordlist">${st.items.map(it=>`<li><span class="y">${it[1]}</span>${it[0]}</li>`).join("")}</ol><button class="btn main" onclick="stageEnd()">ステージ結果へ ▶</button></div>`; return; }
    drawOrder(st,`<div class="fb good">⭕ ${st.items[i][1]}：${st.items[i][0]}</div>`);
  }else{
    const want=S.on;
    if(!S.omiss[want]){ S.omiss[want]=1; mark(false,{si:S.si,q:`${want+1}番目`,a:`${st.items[want][1]} ${st.items[want][0]}`}); }
    const el=document.getElementById("o"+i); el.classList.add("ng","shake");
    document.getElementById("fb").innerHTML=`<div class="fb bad">❌ 「${st.items[i][0]}」はもっとあと！</div>`;
  }
}


/* ---------- 流れをつなげ（3つ） ---------- */
function playFlow(st){ S.qk=0; drawFlow(st); }
function drawFlow(st,fb){
  const q=st.qs[S.qk];
  if(fb===undefined){ S.fo=shuffle(q.items.map((x,i)=>i)); S.fn=0; S.fmiss=false; S.fqr=q.items.map((x,i)=>QR(st,"流れ「"+q.items.join("→")+"」の"+(i+1)+"番目")); }
  const N=["①","②","③"];
  app.innerHTML=`<div class="card">
    <div class="small">${S.qk+1} / ${st.qs.length}${q.who?`　<span class="tagline">${q.who}</span>`:""}</div>
    <div class="q">起きた順にタップしよう</div>
    <ol class="ordlist">${q.items.map((it,i)=>i<S.fn?`<li><span class="y">${N[i]}</span>${it}</li>`:(i===S.fn?`<li class="empty">${N[i]} は…？ ${S.fqr[i]}</li>`:`<li class="empty" style="opacity:.5">${N[i]}</li>`)).join("")}</ol>
    ${S.fo.filter(i=>i>=S.fn).map(i=>`<button class="opt" id="f${i}" onclick="fPick(${i})"><span>${q.items[i]}</span></button>`).join("")}
    <div id="fb">${fb||""}</div>
  </div>`;
}
function fPick(i){
  const st=APP.stages[S.si]; const q=st.qs[S.qk];
  HUB.log({sec:st.name, q:"流れ「"+q.items.join("→")+"」の"+(S.fn+1)+"番目", ans:q.items[i], ok:i===S.fn, correct:q.items[S.fn], kind:"流れ"});
  if(i===S.fn){
    S.fn++;
    if(S.fn>=q.items.length){
      mark(!S.fmiss, S.fmiss?null:undefined); stepDone();
      const last=S.qk===st.qs.length-1;
      app.innerHTML=`<div class="card">
        <div class="small">${S.qk+1} / ${st.qs.length}${q.who?`　<span class="tagline">${q.who}</span>`:""}</div>
        <ol class="ordlist">${q.items.map((it,k)=>`<li><span class="y">${["①","②","③"][k]}</span>${it}</li>`).join("")}</ol>
        <div class="fb ${S.fmiss?"bad":"good"}">${S.fmiss?"✅ 流れがつながった！":"⭕ ノーミスでつながった！"}${q.exp?`<div class="n">${q.exp}</div>`:""}</div>
        <button class="btn main" onclick="${last?"stageEnd()":"S.qk++;drawFlow(APP.stages[S.si])"}">${last?"ステージ結果へ ▶":"次へ ▶"}</button></div>`;
      return;
    }
    drawFlow(st,`<div class="fb good">⭕ つながった！</div>`);
  }else{
    if(!S.fmiss){ S.fmiss=true; S.miss.push({si:S.si,q:"流れ："+q.items.join(" → "),a:q.items.join(" → ")}); }
    const el=document.getElementById("f"+i); el.classList.add("ng","shake");
    document.getElementById("fb").innerHTML=`<div class="fb bad">❌ 「${q.items[i]}」はもっとあと！</div>`;
  }
}

/* ---------- さがせ（まちがいさがし・なかまはずれ・4択） ---------- */
function pickQ(st,q){ return (q.q||st.ask)+(st.qs.filter(x=>(x.q||st.ask)===(q.q||st.ask)).length>1?"（"+q.opts.join("／")+"）":"")+(q.img?"［画像："+q.img+"］":""); }
function playPick(st){ S.qs=shuffle(st.qs.map((x,i)=>i)); S.qk=0; drawPick(st); }
function drawPick(st){
  const q=st.qs[S.qs[S.qk]]; S.pmiss=0; S.po=shuffle(q.opts.map((x,i)=>i));
  app.innerHTML=`<div class="card">
    <div class="small">${S.qk+1} / ${st.qs.length}</div>
    <div class="q">${q.q||st.ask}</div>${QR(st,pickQ(st,q))}
    ${pic(q.img,q.cap)}
    ${S.po.map((i,k)=>`<button class="opt" id="p${i}" onclick="pPick(${i})"><span class="mk">${MK[k]}</span><span>${q.opts[i]}</span></button>`).join("")}
    <div id="fb"></div>
  </div>`;
}
function pPick(i){
  const st=APP.stages[S.si]; const q=st.qs[S.qs[S.qk]];
  const el=document.getElementById("p"+i);
  HUB.log({sec:st.name, q:pickQ(st,q), ans:q.opts[i], ok:i===q.ans, correct:q.opts[q.ans], kind:"選択"});
  if(i===q.ans){
    const prec={si:S.si,q:(q.q||st.ask)+"<br><span class='small'>"+q.opts.join("／")+"</span>",a:q.opts[q.ans]+(q.exp?"<br><span class='small'>"+q.exp+"</span>":"")};
    if(!S.pmiss) mark(true); else if(S.pmiss===1) half(prec); else mark(false,prec);
    stepDone();
    document.querySelectorAll(".opt").forEach(b=>b.disabled=true); el.classList.add("ok");
    const last=S.qk===st.qs.length-1;
    document.getElementById("fb").innerHTML=`<div class="fb good">${!S.pmiss?"⭕ 正解！":S.pmiss===1?"⭕ 2回目で正解！":"⭕ 正解！"}<div class="n">${q.exp||""}</div></div>
      <button class="btn main" onclick="${last?"stageEnd()":"S.qk++;drawPick(APP.stages[S.si])"}">${last?"ステージ結果へ ▶":"次へ ▶"}</button>`;
    setTimeout(()=>{const f=document.getElementById("fb");f&&f.scrollIntoView({behavior:"smooth",block:"center"});},60);
  }else{
    S.pmiss=(S.pmiss||0)+1;
    el.classList.add("ng","shake"); el.disabled=true;
    if(q.opts.length===2){
      mark(false,{si:S.si,q:(q.q||st.ask)+"<br><span class='small'>"+q.opts.join("／")+"</span>",a:q.opts[q.ans]+(q.exp?"<br><span class='small'>"+q.exp+"</span>":"")});
      stepDone();
      document.querySelectorAll(".opt").forEach(b=>b.disabled=true); document.getElementById("p"+q.ans).classList.add("ok");
      const last=S.qk===st.qs.length-1;
      document.getElementById("fb").innerHTML=`<div class="fb bad">❌ 先なのは「${q.opts[q.ans]}」<div class="n">${q.exp||""}</div></div>
        <button class="btn main" onclick="${last?"stageEnd()":"S.qk++;drawPick(APP.stages[S.si])"}">${last?"ステージ結果へ ▶":"次へ ▶"}</button>`;
      return;
    }
    document.getElementById("fb").innerHTML=`<div class="fb bad">❌ ちがうよ。${q.why&&q.why[i]?`<div class="n">${q.why[i]}</div>`:"もう一度！"}</div>`;
  }
}

/* ---------- 書いてこたえる（ヒント・穴うめ） ---------- */
function playType(st){ S.qs=shuffle(st.qs.map((x,i)=>i)); S.qk=0; drawType(st); }
function drawType(st){
  const q=st.qs[S.qs[S.qk]]; S.hn=1; S.tmiss=false; S.tfb=false; S.tpen=false; S.t4=0; S.tqr=QR(st,TQ(st,q),"記述");
  renderType(st,q);
}
function renderType(st,q,msg){
  const clz=q.cloze?`<div class="cloze">${q.cloze.replace("＿＿",'<span class="blank">？</span>')}</div>`:"";
  const hints=q.hints?`<ul class="hints" id="hintsUL">${q.hints.slice(0,S.hn).map((h,k)=>`<li><span class="hn">ヒント${k+1}</span>${h}</li>`).join("")}</ul>`:"";
  const more=q.hints&&S.hn<q.hints.length?`<button class="btn sub" style="flex:1" onclick="S.hn++;renderType(APP.stages[S.si],APP.stages[S.si].qs[S.qs[S.qk]])">ヒントをもう1つ 💡</button>`:"";
  let body;
  if(!S.tfb){
    body=`<div class="inbox"><input id="ansIn" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="ここに答えを入力" onkeydown="if(event.key==='Enter'&&!event.isComposing){tSubmit()}"></div>
      <button class="btn main" onclick="tSubmit()">こたえる ✍️</button>
      <div class="row2">${more}<button class="btn sub" style="flex:1" onclick="tGive()">わからない（4択にする）</button></div>`;
  }else{
    S.to=S.to||shuffle(q.choices.map((x,i)=>i));
    body=`<div class="small" style="margin-top:8px;font-weight:700">🔁 4択で再チャレンジ！</div>`+S.to.map((i,k)=>`<button class="opt" id="t${i}" onclick="tPick(${i})"><span class="mk">${MK[k]}</span><span>${q.choices[i]}</span></button>`).join("");
  }
  app.innerHTML=`<div class="card">
    <div class="small">${S.qk+1} / ${st.qs.length}${q.hints?`　（ヒントが少ないほどすごい！）`:""}</div>
    <div class="q">${q.q||st.q||st.ask||""}</div>${S.tqr||""}
    ${pic(q.img,q.cap)}${clz}${hints}${body}
    <div id="fb">${msg||""}</div>
  </div>`;
}
function tSubmit(){
  const st=APP.stages[S.si]; const q=st.qs[S.qs[S.qk]];
  const v=document.getElementById("ansIn").value, nv=norm(v);
  if(!nv){ document.getElementById("fb").innerHTML=`<div class="fb bad">答えを入力してね</div>`; return; }
  HUB.log({sec:st.name, q:TQ(st,q), step:"記述", ans:v, ok:hit(q.ans,nv), correct:q.ans[0], kind:"記述", note:((!hit(q.ans,nv)&&hit(q.kana,nv))?"読みは合っている（漢字で書けず）　":"")+(q.hints?"ヒント"+S.hn+"個目まで見た":"")});
  if(hit(q.ans,nv)){ if(!S.tpen){ mark(true); tDone(st,q,`⭕ 正解！「${q.ans[0]}」${q.hints&&S.hn===1?" ヒント1つで当てた！すごい！":""}`); } else { half(tRec(q)); tDone(st,q,`⭕ 正解！「${q.ans[0]}」（2回目）`); } return; }
  if(hit(q.kana,nv)){ S.tpen=true; document.getElementById("fb").innerHTML=`<div class="fb" style="background:#fff6dc;border:2px solid var(--gold)">👀 読みはOK！こんどは<b>漢字</b>で書いてみよう</div>`; return; }
  if(q.hints&&S.hn<q.hints.length){
    if(!S.tmiss){ S.tmiss=true; } S.tpen=true;
    S.hn++; renderType(st,q,`<div class="fb bad">❌ 「${v}」ではないよ。ヒントを1つ追加！</div>`); return;
  }
  tFail(st,q,v);
}
function TQ(st,q){ return (q.cloze||q.q||st.q||st.ask||"")+(q.hints&&q.hints[0]?"（ヒント1："+q.hints[0]+"）":""); }
function tGive(){ const st=APP.stages[S.si]; const q=st.qs[S.qs[S.qk]]; HUB.log({sec:st.name, q:TQ(st,q), step:"記述", ans:"（わからない）", ok:false, correct:q.ans[0], kind:"記述"}); tFail(st,q,""); }
function tRec(q){ return {si:S.si,q:(q.cloze||q.q||"")+(q.hints?"<br>"+q.hints.join("／"):""),a:q.ans[0]}; }
function tFail(st,q,v){
  S.tpen=true;
  S.tfb=true; S.to=null;
  renderType(st,q,`<div class="fb bad">${v?`❌ 「${v}」はちがうみたい…`:"🤔 だいじょうぶ、ここから思い出そう"}</div>`);
}
function tPick(i){
  const st=APP.stages[S.si]; const q=st.qs[S.qs[S.qk]]; const el=document.getElementById("t"+i);
  HUB.log({sec:st.name, q:TQ(st,q), step:"4択で再挑戦", ans:q.choices[i], ok:i===0, correct:q.choices[0], kind:"選択"});
  if(i===0){ if(!S.t4) half(tRec(q)); else mark(false,tRec(q)); document.querySelectorAll(".opt").forEach(b=>b.disabled=true); el.classList.add("ok"); tDone(st,q,S.t4?"✅ 正解！こんどは書けるようにしよう":"✅ 4択で正解！　こんどは書けるようにしよう"); }
  else{ S.t4=(S.t4||0)+1; el.classList.add("ng","shake"); el.disabled=true; document.getElementById("fb").innerHTML=`<div class="fb bad">❌ ちがうよ。もう一度！</div>`; }
}
function tDone(st,q,head){
  stepDone(); S.to=null;
  const ul=document.getElementById("hintsUL");
  if(ul&&q.hints){ ul.innerHTML=q.hints.map((h,k)=>`<li${k>=S.hn?' style="border-left-color:var(--green)"':''}><span class="hn">ヒント${k+1}</span>${h}${k>=S.hn?' <span class="small">（答えのあとで表示）</span>':''}</li>`).join(""); S.hn=q.hints.length; }
  const last=S.qk===st.qs.length-1;
  const inp=document.getElementById("ansIn"); if(inp) inp.disabled=true;
  document.querySelectorAll(".card .row2, .card .btn.main").forEach(b=>{ if(!b.closest("#fb")) b.style.display="none"; });
  document.getElementById("fb").innerHTML=`<div class="fb good">${head}<div class="n">${q.exp||""}</div></div>
    <button class="btn main" onclick="${last?"stageEnd()":"S.qk++;drawType(APP.stages[S.si])"}">${last?"ステージ結果へ ▶":"次へ ▶"}</button>`;
  setTimeout(()=>{const f=document.getElementById("fb");f&&f.scrollIntoView({behavior:"smooth",block:"center"});},60);
}

if(window.CATS&&!DRILL_CAT) drillPick(); else goTitle();
(function(){ let n=""; try{n=new URLSearchParams(location.search).get("stage")||"";}catch(e){} if(!n) return; const i=APP.stages.findIndex(s=>s.name===n); if(i>=0) startRun([i]); })();
