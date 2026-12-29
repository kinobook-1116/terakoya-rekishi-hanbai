/* tools/port_kotoba.py が作る（もとはゲーム館の sougou.html?mode=word）。直接直さない。
   play.html?word=言葉 … その言葉と関係のある問題を、遊べる時代のドリルから集めて解く画面。
   問題をわたすかどうかは、いつも GAS が決める（買っていない時代の問題は受けとれない） */
window.KOTOBA=(function(){
const WORD=(()=>{ try{ return (new URLSearchParams(location.search).get("word")||"").replace(/（[^）]*）$/,"").trim().slice(0,40); }catch(e){ return ""; } })();
const C=window.CATS;
let POOL=[], HINT={}, YMID, RELS=[], NOTE="";
function shuffle(a){ a=a.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }
const ERAS=[["genshi", "原始・古墳"], ["asuka", "飛鳥"], ["nara", "奈良"], ["heian", "平安"], ["kamakura", "鎌倉"], ["muromachi", "室町"], ["azuchi", "安土・桃山"], ["edo1", "江戸前期"], ["edo2", "江戸中期"], ["bakumatsu", "江戸後期（幕末）"], ["meiji", "明治"], ["taisho", "大正"], ["showa1", "昭和（戦前・戦中）"], ["showa2", "昭和（戦後）"]];
const eraName=id=>(ERAS.find(e=>e[0]===id)||[,""])[1];
const YR=new Map(), yrOf=it=>{ const y=YR.get(it); return y==null?9999:y; };
const byYr=a=>a.map((x,i)=>[x,i]).sort((a,b)=>yrOf(a[0])-yrOf(b[0])||a[1]-b[1]).map(x=>x[0]);
const isNen=st=>(st.qs||[]).some(q=>q.opts&&q.opts.every(o=>/^\d+年$/.test(o)));

function unitsOf(P){
  /* 記録係（HUB.log）と同じく、タグを外して空白（全角も）を1つにそろえてから比べる */
  const hs=t=>{const d=document.createElement("div");d.innerHTML=String(t==null?"":t);return (d.textContent||"").replace(/\s+/g," ").trim().slice(0,400);};
  const st=P.st, K=(q,step)=>[P.game,hs(st._sec||st.name),hs(q),step||""].join("|");
  if(st.type==="sort") return st.items.map(it=>({it,keys:[K((st.ask||"どのグループ？")+"："+(it[0]||it[4]))]}));
  if(st.type==="match") return st.pairs.map(it=>({it,keys:[K(it[0])]}));
  if(st.type==="pick") return st.qs.map(q=>{ const t=q.q||st.ask; const dup=st.qs.filter(x=>(x.q||st.ask)===t).length>1; return {it:q,keys:[K(t+(dup?"（"+q.opts.join("／")+"）":""))]}; });
  if(st.type==="flow") return st.qs.map(q=>({it:q,keys:q.items.map((x,n)=>K("流れ「"+q.items.join("→")+"」の"+(n+1)+"番目"))}));
  if(st.type==="type") return st.qs.map(q=>{ const t=TQ(st,q); return {it:q,keys:[K(t,"記述"),K(t,"4択で再挑戦")]}; });
  if(st.type==="tf") return st.qs.map(q=>({it:q,keys:!q.opts?[K(TQ(st,q),"記述"),K(TQ(st,q),"4択で再挑戦")]:[K(q.q+"（"+q.opts.slice().sort().join("／").slice(0,160)+"）")]}));
  return [];
}
function miniStage(P,items,label){
  const st=JSON.parse(JSON.stringify(P.st));
  st._e=ERAS.findIndex(e=>e[0]===P.era); st._yr=JUNBAN_ALL.mean(items.map(yrOf));
  if(st.qs&&!isNen(P.st)){ items=byYr(items); st._ord=1; }
  if(st.type==="sort") st.items=items; else if(st.type==="match") st.pairs=items; else { st._all=st.qs; st.qs=items; }
  st.relay=false; st.chain=null; st._sec=P.st._sec||P.st.name; /* 名前を変えたステージは、記録を前の名前のまま続ける（_sec） */ st._game=P.game; st._title=P.title;
  const c=C&&C.info(P.cat);
  st.name=`【${eraName(P.era)}${c&&P.cat!=="sougou"?"・"+c.name:""}】${P.st.name}`+(label||"");
  return st;
}
function gbase(w){ return String(w).replace(/（[^）]*）$/,""); }
function ansOf(st,it){
  const t=st.type, f=x=>String(x||"").replace(/（[^）]*）$/,"");
  if(t==="pick") return f(it.opts&&it.opts[it.ans]);
  if(t==="type") return f(it.ans&&it.ans[0]);
  if(t==="match") return f(it[0]);
  if(t==="sort") return f(Array.isArray(it)?it[0]:it);
  return "";
}
function unitRate(u,all){ let r=null; u.keys.forEach(k=>{ const x=all[k]; if(x&&x.fn){ const v=Math.max(0,x.fn-(x.fmiss||0))/x.fn; if(r===null||v<r) r=v; } }); return r; }
let WNAME=WORD, WCAND=null, WK="mix";   /* WK："mix"＝ランダム、"weak"＝苦手な順、ほかは解き方（ステージの type） */
/* 「承久」のように名前のとちゅうで切れた言葉は、辞書にある名前（承久の乱）で出す */
function wordName(WD=WORD){ const WORD=WD;
  const G=(window.GLOSSARY||[]).map(g=>gbase(g.w)); if(!WORD||G.includes(WORD)) return WORD;
  const f=G.filter(w=>w.startsWith(WORD+"の")&&/^の(乱|変|役|戦い|改革|飢饉)$/.test(w.slice(WORD.length)));
  return f.length===1?f[0]:WORD;
}
/* その言葉と関係のある問題だけを集める（2026-12-25 木野さん：壇ノ浦の1問目に「遣唐使が取りやめられたのは何年？」が出た。誤答の説明にだけ言葉があった）。
   {P,items,t:解き方,tier,a:答え,r:正答率,own:その言葉をそのまま答える問題}。tier：0＝その言葉が答え、1＝問題文・ヒント・正しい文に出てくる、
   2＝正解の解説の本文や、正誤のまちがいの文に出てくる／辞書の説明に出てくる言葉（壇ノ浦なら源義経）が答え、
   3＝誤答の選択肢だけに出てくるが、同じ種類で年も近い（壇ノ浦と承久の乱）。
   誤答の説明（yo・why）・くらべてみようの表・時代の軸（🧭）・「ほかは、…」にだけ出てくる問題は入れない */
function wordKeys(){
  /* 「守護・地頭」は分けてさがす。「鳥羽・伏見の戦い」のような1つの名前は分けない（後鳥羽上皇に当たってしまう） */
  const one=/(戦い|乱|変|役|条約|事件|運動|一揆)$/.test(WNAME);
  const a=(one?[WNAME]:WNAME.split(/[・／]/).map(x=>x.trim())).filter(x=>x.length>=2||x===WNAME);
  return a.map(k=>{ const m=/^(.{2,})の戦い$/.exec(k); return m&&!/[・／]/.test(k)?m[1]:k; });   /* 「壇ノ浦で平氏をほろぼした」も当たるように */
}
const expBody=e=>String(e||"").replace(/<table[\s\S]*?<\/table>/g,"").replace(/<b>📋[^<]*<\/b>/g,"").replace(/🧭[\s\S]*?(<br>|$)/g,"").replace(/ほかは[\s\S]*?(。|$)/g,"").replace(/<[^>]*>/g,"");
function wordCands(){
  if(WCAND) return WCAND;
  const keys=wordKeys(), full=[WNAME].concat(keys);
  /* 1字の言葉（能・刀）は、ほかの漢字とつながっているとき（才能・刀狩）は数えない */
  const res=keys.map(k=>k.length===1?new RegExp("(?<!\\p{sc=Han})"+k+"(?!\\p{sc=Han})","u"):{test:t=>t.includes(k)});
  const txt=x=>x==null?"":String(typeof x==="string"?x:JSON.stringify(x)).replace(/<[^>]*>/g,""), has=x=>{ const t=txt(x); return res.some(r=>r.test(t)); };
  const same=t=>{ const a=gbase(t||""); return !!a&&(full.includes(a)||["の戦い","の乱","の変","の役"].some(x=>a+x===WNAME)); }, G=(window.GLOSSARY||[]), me=G.find(g=>gbase(g.w)===WNAME), kind=(window.DKIND||{})[WNAME];
  const rel=new Set(me?G.map(g=>gbase(g.w)).filter(w=>w.length>=3&&!same(w)&&me.d.includes(w)):[]);
  if(HINT.rel) HINT.rel.forEach(w=>rel.add(w)); RELS=[...rel];
  const all=HUBKIT.lists().all, out=[], near=[];
  POOL.forEach(P=>{
    const st=P.st, T=st.type, us=unitsOf(P).filter(u=>!u.it.off), bin=it=>T==="sort"&&st.bins?st.bins[it[1]]:"";
    const tier=u=>{
      const it=u.it, a=ansOf(st,it);
      if(same(a)||same(bin(it))||(T==="match"&&same(it[1]))) return 0;
      if(Array.isArray(it)) return has(it[0])||has(bin(it))||(T==="match"&&has(it[1]))?1:has(expBody(it[2]))?2:9;
      const right=T==="tf"?(it.opts||[]).filter((o,i)=>[].concat(it.ans).includes(i)):T==="pick"?[a]:[];
      if(T==="tf"&&right.length===1&&same(txt(right[0]))) return 0;
      if([it.q,it.cloze,it.hints,it.items].some(has)||right.some(has)) return 1;
      if(has(expBody(it.exp))||rel.has(a)||(T==="tf"&&(it.opts||[]).some(o=>has(o)&&txt(o).length>=15))) return 2;
      return kind&&(window.DKIND||{})[a]===kind&&[it.opts,it.choices].some(has)?3:9;
    };
    const hit=us.map(u=>[u,tier(u)]).filter(x=>x[1]<9); if(!hit.length) return;
    /* ペア合わせは1対1にならないよう、組を全部出す（復習と同じ）。組で1問 */
    if(T==="match"){ const rs=us.map(u=>unitRate(u,all)).filter(r=>r!==null); out.push({P,t:T,items:us.map(u=>u.it),tier:Math.min(...hit.map(x=>x[1])),a:"",r:rs.length?Math.min(...rs):null}); return; }
    hit.forEach(([u,t])=>(t===3?near:out).push({P,t:T,items:[u.it],tier:t,a:ansOf(st,u.it),r:unitRate(u,all),own:t===0&&T!=="sort"}));
  });
  /* 誤答にだけ出てくる問題は、その言葉の年から40年より近いものだけ */
  const ys=out.filter(c=>c.tier===0).map(c=>yrOf(c.items[0])).filter(y=>y<9999).sort((a,b)=>a-b), y=HINT.y!==undefined?HINT.y:ys[ys.length>>1]; YMID=y;
  WALL=out.concat(near.filter(c=>y!==undefined&&Math.abs(yrOf(c.items[0])-y)<=40));
  return WCAND=wordAngle(WALL);
}
/* 2026-12-29 木野さん「関連問題は違う角度からの問題にしてよ。同じ答えを書くんじゃ簡単すぎやしないか」：
   その言葉をそのまま答える問題（own）は出さない。ちがう角度の問題が3問より少ない言葉だけ、さいごに1問足す（書く問題を先に）。
   ちがう角度の問題が1問もない言葉では、own を全部出す */
let WALL=[];
function wordAngle(L){
  const o=L.filter(c=>!c.own), w=L.filter(c=>c.own).sort((a,b)=>(b.t==="type")-(a.t==="type"));
  return o.length>=3?o:o.concat(o.length?w.slice(0,1):w);
}
const WN=[5,10,20], WKIND=[["mix","🎲","ランダム","問からまぜて"],["weak","💪","苦手な順","問を正答率の低い順に"],["pick","🔍","言葉をえらぶ"],["type","✍️","言葉を書く"],["tf","⭕","正しい文をえらぶ"],["sort","🗂","仕分け"],["match","🧩","組み合わせ（ペア）"],["flow","➡️","流れをつなげ"]];
const wordList=()=>wordCands().filter(c=>WK==="mix"||WK==="weak"||c.t===WK);
/* n：問題の数（0＝全部） */
function buildWord(n){
  const L=shuffle(wordList()), ms=a=>a.map(c=>miniStage(c.P,c.items)); n=Math.min(n||L.length,L.length);
  /* 苦手な順：まちがえたことのある問題（正答率の低い順）→ まだ解いていない問題 → いつも正解の問題 */
  if(WK==="weak"){ const g=c=>c.r===null?1:c.r<1?c.r:2; return ms(L.sort((a,b)=>g(a)-g(b)||a.tier-b.tier).slice(0,n)); }
  /* 関係の深い順に、同じ答えが重ならないように。その言葉をそのまま答える問題（own）は、ほかで足りないときだけ */
  const lv=c=>c.own?9:c.tier;
  L.sort((a,b)=>lv(a)-lv(b));
  const out=[], used=new Set(), add=c=>{ out.push(c); if(c.a) used.add(c.a); };
  L.forEach(c=>{ if(out.length<n&&lv(c)<3&&!(c.a&&used.has(c.a))) add(c); });
  L.forEach(c=>{ if(out.length<n&&!out.includes(c)) add(c); });
  if(WK!=="mix") return JUNBAN_ALL.stages(ms(out));
  /* ランダムでも、はじめの3問は関係の深い問題（答えはばらばらに）。誤答にだけ出てくる問題と、その言葉をそのまま答える問題はいちばんうしろ */
  const mixd=shuffle(out), deep=[], seen=new Set();
  mixd.forEach(c=>{ const k=c.a; if(deep.length<3&&lv(c)<=1&&!(k&&seen.has(k))){ deep.push(c); seen.add(k); } });
  mixd.forEach(c=>{ if(deep.length<3&&lv(c)<=1&&!deep.includes(c)) deep.push(c); });
  return ms(deep.concat(mixd.filter(c=>!deep.includes(c)).sort((a,b)=>(lv(a)>2)-(lv(b)>2))));
}
function wordTitle(){
  WNAME=HINT.name||wordName(); WCAND=null;
  APP.title="「"+WNAME+"」の問題"; APP.icon="📖";
  const all=wordCands(), cnt=k=>all.filter(c=>c.t===k).length, ks=WKIND.slice(2).filter(k=>cnt(k[0])), m=wordList().length, K=WKIND.find(k=>k[0]===WK);
  const row=k=>`<button type="button" class="wrow${WK===k[0]?" sel":""}" aria-pressed="${WK===k[0]}" onclick="KOTOBA.kind('${k[0]}')"><span class="ic">${k[1]}</span><span>${k[2]}<small>${k[3]?all.length+k[3]:cnt(k[0])+"問"}</small></span></button>`;
  app.innerHTML=`<div class="card">
    <h1 class="center">📖「${HUBESC(WNAME)}」の問題</h1>
    ${all.length?`<p class="lead center">この言葉と関係のある問題が、${all.length}問あるよ。</p>
    <div class="wcols"><div><div class="wrows">${WKIND.slice(0,2).map(row).join("")}</div>
    ${ks.length>1?`<div class="wh">✏️ 解き方で選ぶ</div><div class="wrows">${ks.map(row).join("")}</div>`:""}</div>
    <div class="wc2"><div class="wh">${K[2]}：<span style="white-space:nowrap">何問やる？</span></div>
    <div class="wnums">${WN.filter(x=>x<m).map(x=>`<button type="button" class="wrow" onclick="KOTOBA.start(${x})">${x}問</button>`).join("")}<button type="button" class="wrow" onclick="KOTOBA.start(0)"><span>全部<small>${m}問</small></span></button></div></div></div>`
      :`<p class="lead center">いま遊べる時代には、この言葉の問題がないよ。</p>`}
    <p class="small center" style="margin-top:16px">各時代の問題から集めているよ。相談役・ゲーム・地図の問題は、ここには出ないよ。</p>${NOTE}
  </div>`;
}
function startWord(n){ APP.stages=buildWord(n); if(APP.stages.length) startRun(APP.stages.map((s,i)=>i)); }

/* 1つの時代のドリルを POOL に入れる（ゲーム館の loadPool と同じ決まりで、難問・地図・写真の問題は入れない） */
function addEra(A,era){
  A.stages.forEach((st,si)=>{
    if(!st.qs||["pick","type","tf"].indexOf(st.type)<0) return;
    const cat=C?C.catOf("drill-"+era+".html",st.name):""; if(cat==="nanmon") return;
    const t=JSON.stringify(st); if(/\.(jpe?g|png|webp|gif)"/.test(t)||/"img"/.test(t)) return;
    st.qs.forEach((q,i)=>YR.set(q,JUNBAN_ALL.year(A.id,st.name,i)));
    POOL.push({era,si,game:A.id+(cat?"-"+cat:""),title:cat?A.title.replace("分野別ドリル",C.info(cat).name+"ドリル"):A.title,cat:cat||"sougou",st});
  });
}
function script(f){ return new Promise(ok=>{ const s=document.createElement("script"); s.src=f; s.onload=s.onerror=ok; document.head.appendChild(s); }); }
/* 単語帳の辞書（hubkit.js が受けとる）を待つ。来なくても、問題は集められる */
function glossary(){ return new Promise(ok=>{ let n=0; (function w(){ if(window.GLOSSARY||n++>60) return ok(); setTimeout(w,100); })(); }); }
/* 返り値は play-loader.js の getEra と同じ形（app か、読めなかったわけ） */
async function load(getEra){
  await Promise.all([window.KOTOBA_HYOU||script("kotoba-hyou.js"),script("kinds.js"),glossary()]);
  const H=window.KOTOBA_HYOU, h=H&&H.get(WORD); HINT=h||{};
  const own=H?H.owned():null, eras=H?H.eras(WORD,own):[];
  const rs=await Promise.all(eras.map(getEra)); let base=null;
  rs.forEach((j,i)=>{ if(j&&j.ok){ base=base||j.app; addEra(j.app,eras[i]); } });
  const bad=rs.filter(j=>!j||!j.ok), stop=bad.find(j=>j&&j.err==="login")||bad.find(j=>j&&j.err==="limit");
  if(eras.length&&!base&&(stop||bad.some(j=>!j||j.err!=="locked"))) return stop||bad.find(j=>!j||j.err!=="locked");
  if(!base) return {ok:true,empty:"いま遊べる時代には、「"+HUBESC(HINT.name||WORD)+"」の問題がありません。"};
  if(stop&&stop.err==="limit") NOTE='<p class="small center">'+HANBAI.limitMsg()+"</p>";
  POOL.sort((a,b)=>ERAS.findIndex(e=>e[0]===a.era)-ERAS.findIndex(e=>e[0]===b.era)||a.si-b.si);
  return {ok:true,app:{id:"hanbai-word",icon:"📖",title:"言葉の問題",sub:"",host:base.host,ranks:base.ranks,stages:[]}};
}
function HUBESC(t){ return String(t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c])); }
/* エンジン（engine.js）のあとで1回だけ呼ぶ。1問ずつ続けて出す形は、まぜて出題（mix.js）と同じ */
function hook(){
  const st=document.createElement("style"); st.textContent=`@media (min-width:680px){.wcols{display:grid;grid-template-columns:1fr 190px;gap:18px}.wc2{border-left:2px solid var(--line);padding-left:18px}.wc2 .wh{margin-top:0}.wc2 .wnums{grid-template-columns:1fr}}
.wh{font-weight:800;margin:18px 0 8px}.wrows{display:grid;grid-template-columns:1fr 1fr;gap:8px}.wnums{display:grid;grid-template-columns:repeat(auto-fit,minmax(70px,1fr));gap:8px}
.wrow{display:flex;align-items:center;gap:8px;min-height:56px;padding:8px 12px;border:2px solid var(--line);border-radius:14px;background:#fff;box-shadow:0 2px 0 var(--line);font-family:inherit;font-weight:800;font-size:16px;line-height:1.3;color:inherit;text-align:left;cursor:pointer}
.wrow .ic{flex:none;font-size:22px}.wrow small{display:block;font-size:13px;font-weight:700;color:var(--sub)}
.wrow.sel{background:#1d3557;border-color:#1d3557;color:#fff}.wrow.sel small{color:#cfe0f3}.wnums .wrow{justify-content:center;text-align:center;font-size:18px}
`; document.head.appendChild(st);
  MIX.one({ic:"📖",back:"↩️ 問題をえらび直す",leave:()=>{ S=null; header(); wordTitle(); toTop(); document.title=APP.title; },note:()=>S.pi?"":null});
}
return {on:!!WORD,load,hook,title:()=>goTitle(),start:startWord,kind(k){ WK=k; wordTitle(); },
  /* tools/kotoba_hyou.js（表を作る道具）が使う */
  _count(w,apps){ if(apps){ POOL=[]; apps.forEach(([e,A])=>addEra(A,e)); } HINT={}; WNAME=w; WNAME=wordName(w); WCAND=null; wordCands(); const n={}, o={}; WALL.forEach(c=>{ const x=c.own?o:n; x[c.P.era]=(x[c.P.era]||0)+1; }); return {name:WNAME,y:YMID,rel:RELS,n,o}; },
  _hint(w,h){ HINT=h; WNAME=h.name; WCAND=null; const n={}; wordCands().forEach(c=>{ n[c.P.era]=(n[c.P.era]||0)+1; }); return n; }};
})();
