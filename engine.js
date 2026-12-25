/* tools/build_play.py が作る（もとはゲーム館の drills/template.html）。直接直さない */
const APP = window.APP_DATA;

if(window.JUNBAN) JUNBAN.set(APP);
/* "off":true の地図の問題は出さない（drills/maps.json。2026-12-23 木野さん「新羅がどこかは地図問題にしなくてもいい」）。
   データには残すので、ほかの問題のIDは変わらない。組（chain）の番号は、出す問題だけの番号に直す */
APP.stages.forEach(st=>{ if(!(st.qs||[]).some(q=>q.off)) return;
  const at=st.qs.map((q,i)=>q.off?-1:st.qs.slice(0,i).filter(x=>!x.off).length);
  st.qs=st.qs.filter(q=>!q.off); if(st.chain) st.chain.forEach(c=>{ c.g=c.g.map(i=>at[i]); }); });
/* 話の流れ（APP.flow、nagare.js）がある時代は、話の順のステージ一覧にする */
const NAGARE=!!(window.NAGARE_SETUP&&NAGARE_SETUP(APP));
/* 分野ごとに分ける：?cat= の分野のステージだけにする。cat がなければ分野をえらぶ画面 */
const DRILL_CAT=(function(){
  let c=""; try{c=new URLSearchParams(location.search).get("cat")||"";}catch(e){}
  if(!window.CATS||NAGARE) return "";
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
const KIND={map:"地図でえらぶ",sort:"仕分け",match:"組み合わせ（ペア）",order:"ならべかえ",pick:"選択肢でこたえる",type:"記述（書いてこたえる）",flow:"流れをつなげ（ならべかえ）",tf:"〇×（正誤）"};
/* リレーは🔗、難問は🔥（2026-12-23 木野さん） */
function icOf(s){ return s.icon||(s.relay?"🔗":/^🔥/.test(s.name)?"🔥":ICON[s.type]); }
function nmOf(s){ return s.name.replace(/^🔥/,""); }
const MK=["ア","イ","ウ","エ","オ"];
const app=document.getElementById("app"), topEl=document.getElementById("top"), pbar=document.getElementById("pbar"), pfill=document.getElementById("pfill");
let G={best:{}}, S=null;
try{const b=JSON.parse(localStorage.getItem(HANBAI.bestKey(APP.id))||"{}");G.best=b;}catch(e){}
function saveBest(){try{localStorage.setItem(HANBAI.bestKey(APP.id),JSON.stringify(G.best));}catch(e){}}
/* つながる組（st.chain、drills/tsunagi.txt）：組の中は決まった順に続けて出し、あいだに引きの一文を出す。組の順番と、組に入らない問題はまぜる */
function chainUnits(st){ const C=(st.chain||[]).map(c=>c.g), used=new Set([].concat(...C)); return C.concat(st.qs.map((x,i)=>i).filter(i=>!used.has(i)).map(i=>[i])); }
function chainOrder(st){ return [].concat(...shuffle(chainUnits(st))); }
function chainNext(st,order){ const a=order[S.qk], b=order[S.qk+1], c=(st.chain||[]).find(c=>c.g.includes(a)), k=c?c.g.indexOf(a):-1; return c&&b!==undefined&&c.g[k+1]===b?`<div class="rnext"><b>🔗 ${c.n[k]}</b></div>`:""; }
/* 年のあるステージは、年の古い順に出す（junban.js。2026-12-25 木野さん） */
function byYear(st,base){ return window.JUNBAN?JUNBAN.order(st,base):null; }
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function toTop(){window.scrollTo({top:0,behavior:"smooth"});}
/* 表記ゆれをそろえる（別の漢字・旧字・送りがな・「式」「の」・数字。2026-12-18 木野さん） */
function yure(s){
  const M="庖壕臺嶋嶌國學會檜鐵條寶經禮藏傳實稻號靑圓舊黨來對戰爭區縣廢鹽聯舘埜冨晝豐惠榮參將莊壽齊斉繩峯樓櫻澤濱毀廬廻撰嶽崋嚴耀洲", T="包濠台島島国学会桧鉄条宝経礼蔵伝実稲号青円旧党来対戦争区県廃塩連館野富昼豊恵栄参将荘寿斎斎縄峰楼桜沢浜壊盧回選岳華厳曜州";
  s=s.replace(/[庖壕臺嶋嶌國學會檜鐵條寶經禮藏傳實稻號靑圓舊黨來對戰爭區縣廢鹽聯舘埜冨晝豐惠榮參將莊壽齊斉繩峯樓櫻澤濱毀廬廻撰嶽崋嚴耀洲]/g,c=>T[M.indexOf(c)]);
  /* 「226事件」「2-26事件」「5.15事件」「31独立運動」など、日付からついた名前の数字の書き方（2026-12-24 木野さん） */
  s=s.replace(/[-‐‑‒–—−/·•]/g,"").replace(/^[2二](26|二十六|二六)(?=事件|じけん|$)/,"二二六").replace(/^[5五](15|十五|一五)(?=事件|じけん|$)/,"五一五").replace(/^[3三][1一](?=独立|どくりつ|運動|うんどう)/,"三一").replace(/^[5五][4四](?=運動|うんどう)/,"五四").replace(/うぃ/g,"うい");   /* ウイルソンも正しい書き方 */
  s=s.replace(/\d+/g,n=>{const D="〇一二三四五六七八九";n=+n;if(n>=10000)return String(n);let r="",u=[[1000,"千"],[100,"百"],[10,"十"]];for(const [v,k] of u){const q=Math.floor(n/v);if(q){r+=(q>1?D[q]:"")+k;n%=v;}}return r+(n?D[n]:"");});
  s=s.replace(/大坂/g,"大阪").replace(/羽柴秀吉/g,"豊臣秀吉").replace(/厩戸(王|皇子)/g,"聖徳太子").replace(/焼き?[討打]ち/g,"焼打");
  s=s.replace(/ご誓文/g,"御誓文").replace(/お伽草子/g,"御伽草子").replace(/十七条の?憲法/g,"憲法十七条").replace(/じゅう(しち|なな)じょうの?けんぽう/g,"けんぽうじゅうしちじょう").replace(/けんぽうじゅうななじょう/g,"けんぽうじゅうしちじょう").replace(/禁中並びに/g,"禁中並").replace(/日米安保条約/g,"日米安全保障条約").replace(/冷戦/g,"冷たい戦争").replace(/れいせん/g,"つめたいせんそう").replace(/薩長連合/g,"薩長同盟").replace(/[=゠]/g,"").toLowerCase();
  s=s.replace(/([一二三四五六七八九十百])[箇個かヵケヶけがゖ](?=条)/g,"$1が");
  s=s.replace(/(穴|床|あな|ゆか)(式|しき)/g,"$1");
  s=s.replace(/(\p{sc=Han})[のりちきしえげみれいつぎびめ]{1,3}(?=\p{sc=Han})/gu,"$1");
  s=s.replace(/(\p{sc=Han})[りしきちえげ]$/u,"$1");
  s=s.replace(/(.)ゝ/g,"$1$1");
  [[/大山古墳|仁徳天皇陵|仁徳陵古墳|仁徳陵/g,"大仙古墳"],[/蒙古襲来/g,"元寇"],[/下克上/g,"下剋上"],[/上地令/g,"上知令"],[/太安麻呂/g,"太安万侶"],[/太宰府/g,"大宰府"],[/千歯扱/g,"千歯こき"],[/備中(鍬|くわ)/g,"備中ぐわ"],[/唐箕/g,"唐み"],[/仮名|がな/g,"かな"],[/島原天草乱|島原乱/g,"島原天草一揆"],[/打ちこわし|打こわし/g,"打壊"],[/広開土王碑/g,"好太王碑"],[/応仁文明乱/g,"応仁乱"],[/国姓爺/g,"国性爺"]].forEach(([r,v])=>{s=s.replace(r,v);});
  /* 教科書・参考書にある別の書き方・別名（2026-12-24 木野さん「クビライ」）。ほかの人・できごとにも当てはまる名前は足さない */
  s=s.replace(/ゔぁ/g,"ば").replace(/ゔぃ/g,"び").replace(/ゔぇ/g,"べ").replace(/ゔぉ/g,"ぼ").replace(/ゔ/g,"ぶ").replace(/[ふく]びらい(はーん|はん|かあん|かーん|かん)?/g,"ふびらい").replace(/[ちじ]んぎす(はーん|はん|かあん|かーん|かん)?/g,"ちんぎす").replace(/ふらんしすこ・?で・?ざびえる/g,"ふらんしすこざびえる");
  [[/あどるふひ/g,"ひ"],[/ひっとらー/g,"ひとらー"],[/^(ましゅー)?(ぺりー|ぺるり)(提督)?$/,"ぺりー"],[/たうんぜんとはりす/g,"はりす"],[/れざーのふ/g,"れざのふ"],[/(あだむ)?らっ?くすまん/g,"らくすまん"],[/みっどうぇい/g,"みっどうぇー"],[/ぷろしあ/g,"ぷろいせん"],[/^官営/,""],[/倭国/g,"倭"],[/弘法大師/g,"空海"],[/伝教大師/g,"最澄"],[/卜部兼好/g,"吉田兼好"],[/千宗易/g,"千利休"],[/勝(安房|麟太郎)/g,"勝海舟"],[/一橋慶喜/g,"徳川慶喜"],[/足利高氏/g,"足利尊氏"],[/手習所/g,"寺子屋"],[/^まにゅふぁくちゅあ$/,"工場制手工業"],[/石築地/g,"石塁"],[/(やまと|大和)(政権|王権|朝廷)/g,"やまと政権"],[/^連合国軍?(最高司令官)?総司令部$/,"ghq"],[/^国連$/,"国際連合"],[/日清講和条約/g,"下関条約"],[/日露講和条約/g,"ぽーつます条約"],[/世界大恐慌/g,"世界恐慌"],[/一向宗/g,"浄土真宗"],[/法華宗/g,"日蓮宗"],
   /* 後ろに一字つく・略す・古い言い方（2026-12-24 木野さん「勘合符」） */
   [/^勘合[符札]$/,"勘合"],[/^かんごうふ$/,"かんごう"],[/王政復古号令/g,"王政復古大号令"],[/戊辰役/g,"戊辰戦争"],[/御定書百.?条/g,"公事方御定書"],[/竪穴建物/g,"竪穴住居"],[/^関東御成敗/,"御成敗"],[/^(五.{0,2}条の?)誓文$/,"$1御誓文"],[/^徴兵制度?$/,"徴兵令"],[/^戦国家法$/,"分国法"],[/^墨絵$/,"水墨画"],[/^班田制$/,"班田収授法"],[/^墾田永[年世]私財[法令]$/,"墾田永年私財法"],[/^農地解放$/,"農地改革"],[/^冠位十二階(の?制度?)$/,"冠位十二階"],[/^藤原文化$/,"国風文化"],[/建武中興/g,"建武新政"],[/金閣寺/g,"金閣"],[/銀閣寺/g,"銀閣"],[/足利幕府/g,"室町幕府"],[/徳川幕府/g,"江戸幕府"],[/承久変/g,"承久乱"],[/の?大?(飢饉|ききん)/g,"飢饉"],[/富岡製糸工場/g,"富岡製糸場"],[/教育に?関する勅語/g,"教育勅語"],[/^(明治|帝国)憲法$/,"大日本帝国憲法"],[/参覲交代/g,"参勤交代"],[/さんふらんしすこ講和条約/g,"さんふらんしすこ平和条約"]].forEach(([r,v])=>{s=s.replace(r,v);});
  /* 戦いの名前の書き方：合戦＝戦い。壇ノ浦・壇の浦・壇之浦は「の戦い」がなくても同じ（2026-12-24 木野さん） */
  s=s.replace(/(合戦|闘い?|海戦)$/,"戦い").replace(/かっせん$/,"たたかい").replace(/^((?:壇|だん)[の之]?(?:浦|うら))(の?(戦い?|たたかい))?$/,(m,h)=>/^壇[の之]?浦$/.test(h)?"壇浦戦い":/^だんの?うら$/.test(h)?"だんのうらのたたかい":h+(/浦$/.test(h)?"戦い":"の戦い"));
  s=s.replace(/ぢ/g,"じ").replace(/づ/g,"ず");
  return s;
}
function norm(t){return yure(norm0(t));}
function norm0(t){return (t||"").normalize("NFKC").replace(/([一二三四五六七八九十])[箇個ヵヶケかカ]条/g,"$1か条").replace(/大坂/g,"大阪").replace(/羽柴秀吉/g,"豊臣秀吉").replace(/厩戸(王|皇子)/g,"聖徳太子").replace(/[\s　「」『』()（）・、。,.!！?？]/g,"").replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x60)).replace(/[龍澤邊邉齋鷗濱廣澁德髙﨑廐廏]/g,c=>"竜沢辺辺斎鴎浜広渋徳高崎厩厩"["龍澤邊邉齋鷗濱廣澁德髙﨑廐廏".indexOf(c)]).replace(/尊皇/g,"尊王").replace(/らいちょう/g,"らいてう").replace(/雷鳥/g,"らいてう").replace(/(\p{sc=Han})[がゖけ](?=\p{sc=Han})/gu,"$1が").replace(/焼き?[討打]ち/g,"焼打ち").replace(/はしばひでよし/g,"とよとみひでよし").replace(/うまやど(おう|のおうじ|のみこ)/g,"しょうとくたいし").replace(/たて穴/g,"竪穴").replace(/(式|しき)(?=住居|倉庫|じゅうきょ|そうこ)/g,"");}
function esc(t){return t;}
function isSub(a,b){let i=0;for(const ch of b){if(ch===[...a][i])i++;}return i===[...a].length;}
/* 漢字とひらがなのまぜ書き（土ぐう など）で読みが合っているか（2026-12-18 木野さん） */
function mixOK(ans,kana,nv){
  const V=[...nv]; if(!V.some(c=>/\p{sc=Han}/u.test(c))||!V.some(c=>/[ぁ-ゖー]/.test(c))) return false;
  const H=c=>/\p{sc=Han}/u.test(c);
  return (ans||[]).some(a0=>(kana||[]).some(k0=>{
    const A=[...norm(a0)], K=[...norm(k0)], memo=new Map();
    const go=(i,j,p)=>{ const key=i+","+j+","+p; if(memo.has(key)) return memo.get(key); let r=false;
      if(i===A.length) r=(j===V.length&&p===K.length);
      else if(!H(A[i])) r=(V[j]===A[i]&&K[p]===A[i]&&go(i+1,j+1,p+1));
      else{
        if(V[j]===A[i]) for(let q=p+1;q<=K.length&&!r;q++) r=go(i+1,j+1,q);
        for(let n=1;!r&&j+n<=V.length&&p+n<=K.length;n++){ if(H(V[j+n-1])||V[j+n-1]!==K[p+n-1]) break; r=go(i+1,j+n,p+n); }
      }
      memo.set(key,r); return r; };
    return go(0,0,0);
  }));
}
function hit(list,nv){return (list||[]).some(a=>{const na=norm(a);if(na!==nv&&window.NOHIT&&NOHIT(na,nv))return false;const L=[...na].length,M=[...nv].length;return na===nv||(L>=3&&isSub(na,nv)&&M<=L+4)||(L===2&&nv.startsWith(na)&&M<=L+3);});}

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
  if(st.type==="tf") return st.qs.map(q=>!q.opts?[K(TQ(st,q),"記述")]:[K(q.q+"（"+q.opts.slice().sort().join("／").slice(0,160)+"）")]);
  return [];
}
function earnBadge(stages,long){ try{ return window.HUBKIT&&HUBKIT.earnBadge?HUBKIT.earnBadge([].concat(...stages.map(stageKeys)),long):""; }catch(e){ return ""; } }
function header(){
  if(!S){topEl.innerHTML=`<a class="home" href="index.html" title="時代えらびにもどる" aria-label="時代えらびにもどる" style="text-decoration:none;display:flex;align-items:center;justify-content:center">↩️</a><a class="pill" href="index.html" style="flex:1;text-decoration:none;color:inherit">時代えらびにもどる</a>`;pbar.style.display="none";return;}
  const st=APP.stages[S.si];
  topEl.innerHTML=`<button class="home" onclick="goTitle()" title="ステージ一覧にもどる" aria-label="ステージ一覧にもどる">↩️</button><span class="pill" style="flex:1">${icOf(st)} ${nmOf(st)}</span>`;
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
    ${APP.stages.map((s,i)=>`<button class="stagebtn" onclick="startRun([${i}])"><span class="ic">${icOf(s)}</span><span><span class="small">${KIND[s.type]}</span><br>${PICMAIN(s)?"🖼 ":""}${nmOf(s)}</span><span class="st">${G.best[i]!=null?"ベスト "+G.best[i]+"%":""}${earnBadge([s])?"<br>"+earnBadge([s]):""}</span></button>`).join("")}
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
function atPoint(ev){
  const svg=ev.currentTarget&&ev.currentTarget.getScreenCTM?ev.currentTarget:ev.target.ownerSVGElement; if(!svg||!ev.clientX&&!ev.clientY) return null;
  const m=svg.getScreenCTM(); if(!m) return null;
  const c=svg.createSVGPoint(); c.x=ev.clientX; c.y=ev.clientY; const o=c.matrixTransform(m.inverse());
  const ps=[...svg.querySelectorAll(".pf")].reverse();
  for(const p of ps){ if(p.isPointInFill&&p.isPointInFill(o)) return p; }
  return null;
}
function near(ev,name,px){
  const svg=ev.currentTarget&&ev.currentTarget.getScreenCTM?ev.currentTarget:ev.target.ownerSVGElement; if(!svg) return null;
  const t=svg.querySelector(`.pf[data-n="${name}"]`), m=svg.getScreenCTM(); if(!t||!m||!t.isPointInFill) return null;
  const r=(px||14)/m.a, c=svg.createSVGPoint(); c.x=ev.clientX; c.y=ev.clientY; const o=c.matrixTransform(m.inverse());
  for(const k of [0.5,1]) for(let a=0;a<16;a++){ const pt=svg.createSVGPoint(); pt.x=o.x+Math.cos(a*Math.PI/8)*r*k; pt.y=o.y+Math.sin(a*Math.PI/8)*r*k; if(t.isPointInFill(pt)) return t; }
  return null;
}
function pTap(ev){
  if(S.mdone) return;
  const st=APP.stages[S.si], q=st.qs[S.mq[S.qk]], M=MAPS[q.v], B=MAPS[M.base];
  /* どの県かは、タップした位置が県の形の中にあるかで決める（ev.target にたよらない。
     自動で操作する道具は県の要素の「四角い範囲」でクリックすることがあり、となりの県と判定されていた。2026-12-21 Museの報告） */
  let p=atPoint(ev)||(ev.target.closest&&ev.target.closest(".pf"));
  if(!p){ p=near(ev,q.pref); if(!p) return; }
  let n=p.dataset.n;
  /* 県ざかいのすぐそばで正解の県にふれていれば正解にする（県ざかいは細かく、指ではずれやすい。2026-12-21）。
     となりの県の中をタップしたときは、ほんの境目（6px）だけにする（となりの県をねらって押しても正解になっていた。2026-12-22 Museの報告）。
     海をタップしたときは指の幅（14px）まで。 */
  if(n!==q.pref){ const t=near(ev,q.pref,6); if(t){ p=t; n=q.pref; } }
  if(S.mwrong[n]) return;
  const ok=n===q.pref;
  HUB.log({sec:st.name, q:q.q, ans:n, ok, correct:q.pref, kind:"地図", note:S.mh?"ヒント"+S.mh+"まで見た":""});
  if(ok){
    S.mdone=true; mapStar({si:S.si,q:q.q,a:q.pref+(q.exp?"<br><span class='small'>"+q.exp+"</span>":"")}); stepDone();
    p.classList.add("ok"); pLab(B,n,"ok");
    const last=S.qk===st.qs.length-1;
    document.getElementById("fb").innerHTML=`<div class="fb good">⭕ 正解！「${n}」<div class="n">${q.exp||""}</div></div>
      ${chainNext(st,S.mq)}<button class="btn main" onclick="${last?"stageEnd()":"S.qk++;drawMap(APP.stages[S.si])"}">${last?"ステージ結果へ ▶":"次へ ▶"}</button>`;
    setTimeout(()=>{const f=document.getElementById("fb");if(!f)return;const b=f.querySelector(".btn.main")||(f.nextElementSibling&&f.nextElementSibling.matches(".btn")?f.nextElementSibling:null);(b||f).scrollIntoView({behavior:"smooth",block:b?"end":"center"});},60);
  }else{
    S.mwrong[n]=1; S.mmiss=(S.mmiss||0)+1; p.classList.add("ng"); pLab(B,n,"ng");
    document.getElementById("fb").innerHTML=`<div class="fb bad"><i class="ngx" role="img" aria-label="まちがい"></i> そこは「${n}」。もう一度さがしてみよう！</div>`;
  }
}
function playMap(st){
  /* 年の古い順（地図が切りかわっても年を優先）。年のない地図は、地図ごとにまとめて、中では順番をまぜる */
  const by=byYear(st,[].concat(...chainUnits(st))); if(by){ S.mq=by; S.qk=0; return drawMap(st); }
  const vs=[]; st.qs.forEach(q=>{ if(!vs.includes(q.v)) vs.push(q.v); });
  S.mq=(u=>[].concat(...vs.map(v=>[].concat(...u.filter(g=>st.qs[g[0]].v===v)))))(shuffle(chainUnits(st))); S.qk=0; drawMap(st);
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
      ${chainNext(st,S.mq)}<button class="btn main" onclick="${last?"stageEnd()":"S.qk++;drawMap(APP.stages[S.si])"}">${last?"ステージ結果へ ▶":"次へ ▶"}</button>`;
    setTimeout(()=>{const f=document.getElementById("fb");if(!f)return;const b=f.querySelector(".btn.main")||(f.nextElementSibling&&f.nextElementSibling.matches(".btn")?f.nextElementSibling:null);(b||f).scrollIntoView({behavior:"smooth",block:b?"end":"center"});},60);
  }else{
    S.mwrong[id]=1;
    S.mmiss=(S.mmiss||0)+1;
    g.classList.add("ng"); document.getElementById("ml_"+id).classList.add("ng","show");
    document.getElementById("fb").innerHTML=`<div class="fb bad"><i class="ngx" role="img" aria-label="まちがい"></i> そこは「${name}」。もう一度さがしてみよう！</div>`;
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
    <div class="band"><div class="k">ステージ ${S.pi+1} / ${S.plan.length}　${ICON[st.type]} ${KIND[st.type]}</div><div class="t">${PICMAIN(st)?"🖼 ":""}${st.name}</div></div>
    <div class="host"><div class="f">${APP.host.face}</div><div class="b">${st.intro}</div></div>
    <p class="small">${HOW[st.type]||""}</p>
    <p class="small">🎯 ${STARRULE[st.type]||STARRULE._}</p>
    <button class="btn main" onclick="play()">スタート！</button>
  </div>`;
  toTop();
  skipIntro();
}
/* ステージの説明画面は出さずにすぐ始める（木野さん：ホームのカードでこたえ方がわかるので1工程へらす）。
   説明は最初の問題の上に、相棒のひとことと「あそびかた・正解の数え方」（タップで開く）として出す */
function skipIntro(){
  if(!window.ENGINE_OK){ document.addEventListener("engine-ready",skipIntro,{once:true}); return; } /* tf.js などあとで読むスクリプトを待つ */
  const c=app.querySelector(".card"); if(!c||c.querySelector(".stnote")) return;
  const h=c.querySelector(".host"), sm=[...c.querySelectorAll("p.small")].map(p=>p.innerHTML).filter(x=>x.trim());
  play();
  const top=app.querySelector(".card"); if(!top) return;
  const d=document.createElement("div"); d.className="stnote";
  d.innerHTML=(h?`<div class="host">${h.innerHTML}</div>`:"")+(sm.length?`<details class="small" style="margin:0 0 8px"><summary style="cursor:pointer">あそびかた・正解の数え方</summary>${sm.map(x=>`<p class="small">${x}</p>`).join("")}</details>`:"");
  top.insertBefore(d,top.firstChild);
}
const STARRULE={map:"ヒントを見ても、1回目で当てれば正解に数えるよ。最後のヒント（答えの名前）を見たときは数えないよ。",type:"1回目に漢字で書けたら正解に数えるよ。ひらがなだけ・ヒント追加・4択で当てたときは数えないよ。",_:"1回目で正解した問題の割合が正答率になるよ。まちがえても、えらび直してたしかめよう。"};
const HOW={
  sort:"出てくる言葉を、正しいグループのボタンに入れよう。まちがえたら、もう一度！",
  match:"左をタップしてから、右のペアをタップしよう。",
  order:"古いものから順番にタップしよう。",
  pick:"正しいものを1つえらぼう。",
  flow:"3つのできごとを、起きた順（原因→結果）にタップしよう。",
  type:"答えを打ちこもう。ひらがなで読みが合っていたら『漢字で！』と教えてくれるよ。わからなければ選択肢にできる。"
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
    <div class="band" style="text-align:left"><div class="k">ステージクリア！</div><div class="t">${PICMAIN(st)?"🖼 ":""}${st.name}</div></div>
    <div class="small" style="font-weight:800">正答率</div><div class="score">${pct}<span style="font-size:22px">%</span></div><div class="small">1回目で正解 ${got} / ${tot}問</div>
    <div style="font-weight:800">${pct===100?"🎉 かんぺき！":pct>=90?"🌟 すばらしい！":pct>=70?"👍 いい調子！":"💪 もう一回やると、もっとのびる！"}</div>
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
    </div>`:S.total?`<div class="card center" style="margin-top:16px"><h2>🎉 ノーミス！</h2></div>`:""}
  ${missStages.length?`<button class="btn main" onclick="startRun(${JSON.stringify(missStages)})">まちがえたステージだけもう一度</button>`:""}
  <button class="btn ${missStages.length?"sub":"main"}" onclick="goTitle()">タイトルにもどる</button>`;
  toTop();
}
function play(){ const st=APP.stages[S.si]; ({map:playMap,sort:playSort,match:playMatch,order:playOrder,pick:playPick,type:playType,flow:playFlow,tf:window.playTf})[st.type](st); toTop(); }

/* ---------- 画像 ---------- */
function PICMAIN(s){ const a=s.type==="sort"?s.items.map(x=>x[4]):s.type==="match"?s.pairs.map(p=>p[3]):(s.qs||[]).map(q=>q.img); return a.length>0&&a.filter(x=>x&&(!window.IMGSRC||IMGSRC[x])).length*2>=a.length; }
function pic(src,cap){ return src?`<div class="pic">${window.PW?PW(src,`<img src="${IMG(src)}" alt="" onclick="zoom(this.src)">`):`<img src="${IMG(src)}" alt="" onclick="zoom(this.src)">`}<div class="zm">${cap?cap+"　":""}🔍タップで拡大</div></div>`:""; }
function zoom(src){ let lb=document.getElementById("lb"); if(!lb){lb=document.createElement("div");lb.id="lb";lb.onclick=()=>lb.style.display="none";document.body.appendChild(lb);} lb.innerHTML=`<img src="${src}">`; lb.style.display="flex"; }

/* ---------- 仕分け ---------- */
function playSort(st){
  S.sq=shuffle(st.items.map((x,i)=>i)); S.sk=0; S.placed=st.bins.map(()=>[]); S.sqrK=-1; S.miss1=false; S.sh=0; S.boK=-1;
  drawSort(st);
}
function drawSort(st,fb){
  const it=st.items[S.sq[S.sk]];
  if(S.sqrK!==S.sk){ S.sqrK=S.sk; S.sqr=QR(st,(st.ask||"どのグループ？")+"："+(it[0]||it[4])); }
  app.innerHTML=`${fb?`<div class="card prevfb"><div class="pl">▲ 前の問題の答え</div>${fb}</div>`:""}<div class="card">
    <div class="small">${S.sk+1} / ${st.items.length}　${st.ask||"どのグループ？"}</div>${S.sqr}
    ${it[4]?`<div class="itemcard withpic" id="ic">${window.PW?PW(it[4],`<img src="${IMG(it[4])}" alt="" onclick="zoom(this.src)">`):`<img src="${IMG(it[4])}" alt="" onclick="zoom(this.src)">`}<span class="small">🔍タップで拡大</span></div>`:`<div class="itemcard" id="ic">${it[0]}</div>`}
    ${it[3]&&it[3].length?`<div class="shint" id="sh">${sHintHTML(it)}</div>`:""}
    <div class="bins ${st.bins.length===3?"n3":""}">${(!st.shuffleBins?st.bins.map((b,i)=>i):(S.boK===S.sk&&S.bo?S.bo:(S.boK=S.sk,S.bo=shuffle(st.bins.map((b,i)=>i))))).map(i=>`<button class="bin" id="bin${i}" onclick="sortPick(${i})">${st.bins[i]}</button>`).join("")}</div>
    <div id="fb"></div>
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
    /* まちがえて選んだ箱の説明も、次のカードの上に残す（すぐ次へ進むので見直せなかった。2026-12-21 Museの報告） */
    const bad=(S.sbad||[]).map(k=>`<div class="n">🔎 えらんだ「${st.bins[k]}」は… ${st.binHint[k]}</div>`).join("");
    S.placed[b].push(it[0]); S.sk++; S.miss1=false; S.sh=0; S.sbad=[]; stepDone();
    const fb=`<div class="fb good">⭕ ${it[4]?`<img src="${IMG(it[4])}" style="height:48px;vertical-align:middle;border-radius:4px;margin-right:6px">`:""}${it[0]} → ${st.bins[b]}${it[2]?`<div class="n">${it[2]}</div>`:""}${bad}</div>`;
    if(S.sk>=st.items.length){ drawSortDone(st,fb); return; }
    drawSort(st,fb);
  }else{
    if(!S.miss1){ mark(false,{si:S.si,q:it[0],a:st.bins[it[1]]}); S.miss1=true; }
    if(st.binHint&&st.binHint[b]){ S.sbad=S.sbad||[]; if(!S.sbad.includes(b)) S.sbad.push(b); }
    const btn=document.getElementById("bin"+b); btn.classList.add("ng","shake");
    document.getElementById("fb").innerHTML=`<div class="fb bad"><i class="ngx" role="img" aria-label="まちがい"></i> 「${st.bins[b]}」ではないよ。もう一度！${st.binHint&&st.binHint[b]?`<div class="n">${st.binHint[b]}</div>`:""}</div>`;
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
function MIMG(p,h){ if(!(p&&p[3])) return ""; const t=`<img src="${IMG(p[3])}" alt="" style="display:block;max-width:100%;max-height:${h||96}px;margin:0 auto 4px;border-radius:6px">`; return window.PW?PW(p[3],t,1):t; }
function drawMatch(st,fb){
  app.innerHTML=`<div class="card">
    <div class="small">${st.ask||"ペアになるものをつなごう"}（${S.mdone.length} / ${st.pairs.length}）</div>
    <div class="mcols" style="margin-top:8px">
      <div>${S.L.map(i=>`<button class="mc ${S.mdone.includes(i)?"done":""} ${S.sel===i?"sel":""}" style="${S.mdone.includes(i)?`background:${PC[S.mdone.indexOf(i)%PC.length]}`:""}" ${S.mdone.includes(i)?"disabled":""} onclick="mL(${i})">${st.pairs[i][4]==="L"?MIMG(st.pairs[i]):""}${st.pairs[i][0]}${S.mdone.includes(i)?"":S.mqrs[i]}</button>`).join("")}</div>
      <div>${S.R.map(i=>`<button class="mc ${S.mdone.includes(i)?"done":""}" id="mr${i}" style="${S.mdone.includes(i)?`background:${PC[S.mdone.indexOf(i)%PC.length]}`:""}" ${S.mdone.includes(i)?"disabled":""} onclick="mR(${i})">${st.pairs[i][4]==="L"?"":MIMG(st.pairs[i])}${st.pairs[i][1]}</button>`).join("")}</div>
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
    const fb=`<div class="fb good">${MIMG(st.pairs[i],140)}⭕ ${st.pairs[i][0]} ＝ ${st.pairs[i][1]}${st.pairs[i][2]?`<div class="n">${st.pairs[i][2]}</div>`:""}</div>`;
    if(S.mdone.length===st.pairs.length){ try{ if(window.BUDDY&&BUDDY.pairDone) BUDDY.pairDone(st.pairs.map(p=>p[0]),!Object.keys(S.mmiss).length); }catch(e){} app.innerHTML=`<div class="card"><div class="fb good">⭕ ぜんぶつなげた！ 答え合わせ</div><div class="exp">${st.pairs.map(p=>`<div style="margin-bottom:8px;overflow:hidden">${p[3]?`<img src="${IMG(p[3])}" alt="" style="height:56px;float:right;margin:0 0 4px 8px;border-radius:4px">`:""}・<b>${p[0]} ＝ ${p[1]}</b>${p[2]?`<details style="margin:2px 0 0 1em"><summary style="cursor:pointer;color:#1d6fa5;font-size:14px;font-weight:700">詳しく</summary><div style="font-size:14px;margin-top:2px">${p[2]}</div></details>`:""}</div>`).join("")}</div><button class="btn main" onclick="stageEnd()">ステージ結果へ ▶</button></div>`; return; }
    drawMatch(st,fb);
  }else{
    if(!S.mmiss[i]){ S.mmiss[i]=1; mark(false,{si:S.si,q:st.pairs[i][0],a:st.pairs[i][1]}); }
    const el=document.getElementById("mr"+j); el.classList.add("ng","shake");
    document.getElementById("fb").innerHTML=`<div class="fb bad"><i class="ngx" role="img" aria-label="まちがい"></i> 「${st.pairs[i][0]}」と「${st.pairs[j][1]}」はペアじゃないよ</div>`;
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
    if(S.on>=st.items.length){ try{ if(window.BUDDY&&BUDDY.pairDone) BUDDY.pairDone(st.items.map((x,i)=>(st.ask||"古い順")+"："+(i+1)+"番目"),!Object.keys(S.omiss).length,"ならべかえ"); }catch(e){} app.innerHTML=`<div class="card"><div class="fb good">⭕ ならべかえ完成！</div><ol class="ordlist">${st.items.map(it=>`<li><span class="y">${it[1]}</span>${it[0]}</li>`).join("")}</ol><button class="btn main" onclick="stageEnd()">ステージ結果へ ▶</button></div>`; return; }
    drawOrder(st,"");
  }else{
    const want=S.on;
    if(!S.omiss[want]){ S.omiss[want]=1; mark(false,{si:S.si,q:`${want+1}番目`,a:`${st.items[want][1]} ${st.items[want][0]}`}); }
    const el=document.getElementById("o"+i); el.classList.add("ng","shake");
    document.getElementById("fb").innerHTML=`<div class="fb bad"><i class="ngx" role="img" aria-label="まちがい"></i> 「${st.items[i][0]}」はもっとあと！</div>`;
  }
}


/* ---------- 流れをつなげ（3つ） ---------- */
function playFlow(st){ S.fs=byYear(st); S.qk=0; drawFlow(st); }
function flowQ(st){ return st.qs[S.fs?S.fs[S.qk]:S.qk]; }
function drawFlow(st,fb){
  const q=flowQ(st);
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
  const st=APP.stages[S.si]; const q=flowQ(st);
  HUB.log({sec:st.name, q:"流れ「"+q.items.join("→")+"」の"+(S.fn+1)+"番目", ans:q.items[i], ok:i===S.fn, correct:q.items[S.fn], kind:"流れ"});
  if(i===S.fn){
    S.fn++;
    if(S.fn>=q.items.length){
      try{ if(window.BUDDY&&BUDDY.pairDone) BUDDY.pairDone(q.items.map((x,i)=>"流れ「"+q.items.join("→")+"」の"+(i+1)+"番目"),!S.fmiss,"流れ"); }catch(e){}
      mark(!S.fmiss, S.fmiss?null:undefined); stepDone();
      const last=S.qk===st.qs.length-1;
      app.innerHTML=`<div class="card">
        <div class="small">${S.qk+1} / ${st.qs.length}${q.who?`　<span class="tagline">${q.who}</span>`:""}</div>
        <ol class="ordlist">${q.items.map((it,k)=>`<li><span class="y">${["①","②","③"][k]}</span>${it}</li>`).join("")}</ol>
        <div class="fb good">${S.fmiss?"⭕ 流れがつながった！":"⭕ ノーミスでつながった！"}${q.exp?`<div class="n">${q.exp}</div>`:""}</div>
        <button class="btn main" onclick="${last?"stageEnd()":"S.qk++;drawFlow(APP.stages[S.si])"}">${last?"ステージ結果へ ▶":"次へ ▶"}</button></div>`;
      return;
    }
    drawFlow(st,"");
  }else{
    if(!S.fmiss){ S.fmiss=true; S.miss.push({si:S.si,q:"流れ："+q.items.join(" → "),a:q.items.join(" → ")}); }
    const el=document.getElementById("f"+i); el.classList.add("ng","shake");
    document.getElementById("fb").innerHTML=`<div class="fb bad"><i class="ngx" role="img" aria-label="まちがい"></i> 「${q.items[i]}」はもっとあと！</div>`;
  }
}

/* ---------- さがせ（まちがいさがし・なかまはずれ・4択） ---------- */
function pickQ(st,q){ return (q.q||st.ask)+((st._all||st.qs).filter(x=>(x.q||st.ask)===(q.q||st.ask)).length>1?"（"+q.opts.join("／")+"）":"")+(q.img?"［画像："+q.img+"］":""); }
function playPick(st){ S.qs=byYear(st,[].concat(...chainUnits(st)))||chainOrder(st); S.qk=0; drawPick(st); }
function drawPick(st){
  const q=st.qs[S.qs[S.qk]]; S.pmiss=0; S.po=shuffle(q.opts.map((x,i)=>i));
  app.innerHTML=`<div class="card">
    <div class="small">${S.qk+1} / ${st.qs.length}</div>
    <div class="q">${QTX(q,q.q||st.ask)}</div>${QR(st,pickQ(st,q))}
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
    const prec={si:S.si,q:QTX(q,q.q||st.ask)+"<br><span class='small'>"+q.opts.join("／")+"</span>",a:q.opts[q.ans]+(q.exp?"<br><span class='small'>"+q.exp+"</span>":"")};
    if(!S.pmiss) mark(true); else if(S.pmiss===1) half(prec); else mark(false,prec);
    stepDone();
    document.querySelectorAll(".opt").forEach(b=>b.disabled=true); el.classList.add("ok");
    const last=S.qk===st.qs.length-1;
    document.getElementById("fb").innerHTML=`<div class="fb good">${!S.pmiss?"⭕ 正解！":S.pmiss===1?"⭕ 2回目で正解！":"⭕ 正解！"}<div class="n">${q.exp||""}</div></div>
      ${chainNext(st,S.qs)}<button class="btn main" onclick="${last?"stageEnd()":"S.qk++;drawPick(APP.stages[S.si])"}">${last?"ステージ結果へ ▶":"次へ ▶"}</button>`;
    setTimeout(()=>{const f=document.getElementById("fb");if(!f)return;const b=f.querySelector(".btn.main")||(f.nextElementSibling&&f.nextElementSibling.matches(".btn")?f.nextElementSibling:null);(b||f).scrollIntoView({behavior:"smooth",block:b?"end":"center"});},60);
  }else{
    S.pmiss=(S.pmiss||0)+1;
    el.classList.add("ng","shake"); el.disabled=true;
    if(q.opts.length===2){
      mark(false,{si:S.si,q:QTX(q,q.q||st.ask)+"<br><span class='small'>"+q.opts.join("／")+"</span>",a:q.opts[q.ans]+(q.exp?"<br><span class='small'>"+q.exp+"</span>":"")});
      stepDone();
      document.querySelectorAll(".opt").forEach(b=>b.disabled=true); document.getElementById("p"+q.ans).classList.add("ok");
      const last=S.qk===st.qs.length-1;
      document.getElementById("fb").innerHTML=`<div class="fb bad"><i class="ngx" role="img" aria-label="まちがい"></i> 先なのは「${q.opts[q.ans]}」<div class="n ex">${q.exp||""}</div></div>
        ${chainNext(st,S.qs)}<button class="btn main" onclick="${last?"stageEnd()":"S.qk++;drawPick(APP.stages[S.si])"}">${last?"ステージ結果へ ▶":"次へ ▶"}</button>`;
      return;
    }
    document.getElementById("fb").innerHTML=`<div class="fb bad"><i class="ngx" role="img" aria-label="まちがい"></i> ちがうよ。${q.why&&q.why[i]?`<div class="n">${(window.NGT||String)(q.why[i])}</div>`:"もう一度！"}</div>`;
  }
}

/* ---------- 書いてこたえる（ヒント・穴うめ） ---------- */
function playType(st){ S.qs=byYear(st,[].concat(...chainUnits(st)))||chainOrder(st); S.qk=0; drawType(st); }
function drawType(st){
  const q=st.qs[S.qs[S.qk]]; S.hn=1; S.tmiss=false; S.tfb=false; S.tpen=false; S.t4=0; S.tqr=QR(st,TQ(st,q),"記述");
  renderType(st,q);
}
function renderType(st,q,msg){
  const clz=q.cloze&&!q.k?`<div class="cloze">${q.cloze.replace("＿＿",'<span class="blank">？</span>')}</div>`:"";
  const hints=q.hints?`<ul class="hints" id="hintsUL">${q.hints.slice(0,S.hn).map((h,k)=>`<li><span class="hn">ヒント${k+1}</span>${h}</li>`).join("")}</ul>`:"";
  const more=q.hints&&S.hn<q.hints.length?`<button class="btn sub" style="flex:1" onclick="S.hn++;renderType(APP.stages[S.si],APP.stages[S.si].qs[S.qs[S.qk]])">ヒントをもう1つ 💡</button>`:"";
  let body;
  if(!S.tfb){
    body=`<div class="inbox"><input id="ansIn" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="ここに答えを入力" onkeydown="if(event.key==='Enter'&&!event.isComposing){tSubmit()}"></div>
      <button class="btn main" onclick="tSubmit()">こたえる ✍️</button>
      <div class="row2">${more}<button class="btn sub" style="flex:1" onclick="tGive()">わからない（${(q.choices||[]).length||4}択にする）</button></div>`;
  }else{
    S.to=S.to||shuffle(q.choices.map((x,i)=>i));
    body=`<div class="small" style="margin-top:8px;font-weight:700">🔁 ${S.to.length}択で再チャレンジ！</div>`+S.to.map((i,k)=>`<button class="opt" id="t${i}" onclick="tPick(${i})"><span class="mk">${MK[k]}</span><span>${q.choices[i]}</span></button>`).join("");
  }
  app.innerHTML=`<div class="card">
    <div class="small">${S.qk+1} / ${st.qs.length}${q.hints?`　（ヒントが少ないほどすごい！）`:""}</div>
    <div class="q">${QTX(q,q.q||st.q||st.ask||"")}</div>${S.tqr||""}
    ${pic(q.img,q.cap)}${clz}${hints}${body}
    <div id="fb">${msg||""}</div>
  </div>`;
}
/* 入力した文字をそのまま画面に出すとき用（esc() は何もしないので別に作った） */
function escV(t){return String(t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));}
function tSubmit(){
  const st=APP.stages[S.si]; const q=st.qs[S.qs[S.qk]];
  const v=document.getElementById("ansIn").value, two=window.HUBTWO?HUBTWO(q.ans,v,norm,q.kana,q.cloze):"", nv=two||(window.HUBSAME?HUBSAME(q.ans,norm(v),norm,q.cloze):norm(v));
  if(!nv){ document.getElementById("fb").innerHTML=`<div class="fb bad">答えを入力してね</div>`; return; }
  if(two===false){ document.getElementById("fb").innerHTML=`<div class="fb" style="background:#fff6dc;border:2px solid var(--gold)">${HUBNEARMSG}</div>`; return; }
  const cp=hit(q.ans,nv)&&window.HUBCOPY?HUBCOPY(q.ans,v,(q.cloze||q.q||"")+(q.hints||[]).slice(0,S.hn).join("／")):""; if(cp){ document.getElementById("fb").innerHTML=`<div class="fb" style="background:#fff6dc;border:2px solid var(--gold)">${cp}</div>`; return; }
  if(!hit(q.ans,nv)&&!hit(q.kana,nv)&&window.HUBNEAR&&HUBNEAR(q.ans,nv,norm,q.kana)){ document.getElementById("fb").innerHTML=`<div class="fb" style="background:#fff6dc;border:2px solid var(--gold)">${HUBNEARMSG}</div>`; return; }
  HUB.log({sec:st.name, q:TQ(st,q), step:"記述", ans:v, ok:hit(q.ans,nv), correct:q.ans[0], kind:"記述", note:((!hit(q.ans,nv)&&(hit(q.kana,nv)||mixOK(q.ans,q.kana,nv)))?"読みは合っている（漢字で書けず）　":"")+(q.hints?"ヒント"+S.hn+"個目まで見た":"")});
  if(hit(q.ans,nv)){ const alt=window.HUBALT?HUBALT(q.ans,v,norm):""; if(!S.tpen){ mark(true); tDone(st,q,`⭕ 正解！「${q.ans[0]}」${q.hints&&S.hn===1?" ヒント1つで当てた！すごい！":""}${alt}`); } else { half(tRec(q)); tDone(st,q,`⭕ 正解！「${q.ans[0]}」（2回目）${alt}`); } return; }
  const kj=window.HUBKANJI?HUBKANJI(q.ans,v):""; if(kj){ S.tpen=true; document.getElementById("fb").innerHTML=`<div class="fb bad">${kj}<div class="n">上の欄に書き直して、もう一度こたえよう</div></div>`; return; }
  if((hit(q.kana,nv)||mixOK(q.ans,q.kana,nv))){ S.tpen=true; document.getElementById("fb").innerHTML=`<div class="fb" style="background:#fff6dc;border:2px solid var(--gold)">👀 読みはOK！${/[ぁ-んァ-ヶ]/.test((q.ans[0]||"").replace(/の/g,""))?"こんどは<b>漢字もまぜて</b>書いてみよう":"こんどは<b>漢字</b>で書いてみよう"}</div>`; return; }
  if(q.hints&&S.hn<q.hints.length){
    if(!S.tmiss){ S.tmiss=true; } S.tpen=true;
    S.hn++; renderType(st,q,`<div class="fb bad"><i class="ngx" role="img" aria-label="まちがい"></i> 「${escV(v)}」ではないよ。ヒントを1つ追加！</div>`); return;
  }
  tFail(st,q,v);
}
function TQ(st,q){ return (q.cloze||q.q||st.q||st.ask||"")+(q.hints&&q.hints[0]?"（ヒント1："+q.hints[0]+"）":""); }
function tGive(){ const st=APP.stages[S.si]; const q=st.qs[S.qs[S.qk]]; HUB.log({sec:st.name, q:TQ(st,q), step:"記述", ans:"（わからない）", ok:false, correct:q.ans[0], kind:"記述"}); tFail(st,q,""); }
function tRec(q){ return {si:S.si,q:QTX(q,q.cloze||q.q||"")+(q.hints?"<br>"+q.hints.join("／"):""),a:q.ans[0]}; }
function tFail(st,q,v){
  const why=v&&window.HUBWHY?HUBWHY(q.ans,v,norm):"";   /* 惜しい答えには、何がちがうかをひとこと（iikata.txt の「?」） */
  S.tpen=true;
  S.tfb=true; S.to=null;
  renderType(st,q,`<div class="fb bad">${v?`<i class="ngx" role="img" aria-label="まちがい"></i> 「${escV(v)}」はちがうみたい…${why?`<div class="n">${why}</div>`:""}`:"🤔 だいじょうぶ、ここから思い出そう"}</div>`);
}
function tPick(i){
  const st=APP.stages[S.si]; const q=st.qs[S.qs[S.qk]]; const el=document.getElementById("t"+i);
  HUB.log({sec:st.name, q:TQ(st,q), step:"4択で再挑戦", ans:q.choices[i], ok:i===0, correct:q.choices[0], kind:"選択"});
  if(i===0){ if(!S.t4) half(tRec(q)); else mark(false,tRec(q)); document.querySelectorAll(".opt").forEach(b=>b.disabled=true); el.classList.add("ok"); tDone(st,q,S.t4?"⭕ 正解！こんどは書けるようにしよう":"⭕ 選択肢から正解！　こんどは書けるようにしよう"); }
  else{ S.t4=(S.t4||0)+1; el.classList.add("ng","shake"); el.disabled=true; document.getElementById("fb").innerHTML=`<div class="fb bad"><i class="ngx" role="img" aria-label="まちがい"></i> ちがうよ。もう一度！</div>`; }
}
function tDone(st,q,head){
  stepDone(); S.to=null;
  const ul=document.getElementById("hintsUL");
  if(ul&&q.hints){ ul.innerHTML=q.hints.map((h,k)=>`<li${k>=S.hn?' style="border-left-color:var(--green)"':''}><span class="hn">ヒント${k+1}</span>${h}${k>=S.hn?' <span class="small">（答えのあとで表示）</span>':''}</li>`).join(""); S.hn=q.hints.length; }
  const last=S.qk===st.qs.length-1;
  const inp=document.getElementById("ansIn"); if(inp) inp.disabled=true;
  document.querySelectorAll(".card .row2, .card .btn.main").forEach(b=>{ if(!b.closest("#fb")) b.style.display="none"; });
  document.getElementById("fb").innerHTML=`<div class="fb good">${head}<div class="n">${q.exp||""}</div></div>
    ${chainNext(st,S.qs)}<button class="btn main" onclick="${last?"stageEnd()":"S.qk++;drawType(APP.stages[S.si])"}">${last?"ステージ結果へ ▶":"次へ ▶"}</button>`;
  setTimeout(()=>{const f=document.getElementById("fb");if(!f)return;const b=f.querySelector(".btn.main")||(f.nextElementSibling&&f.nextElementSibling.matches(".btn")?f.nextElementSibling:null);(b||f).scrollIntoView({behavior:"smooth",block:b?"end":"center"});},60);
}

if(NAGARE) header(); else if(window.CATS&&!DRILL_CAT) drillPick(); else goTitle();
/* 再読み込みしても、とちゅうの問題からつづける（2026-12-20 Museの報告）。
   問題を出すたびに S をこのタブの sessionStorage に入れ、ページを開き直したら同じ問題から。ステージ結果・一覧にもどると消す */
const SNAPK="hub-snap:"+(location.pathname.split("/").pop()||"index.html")+location.search.replace(/[?&]v=[^&]*/,"");
/* ステージの中身が変わった（問題を足した・直した）あとに古い続きを開くと、問題の番号がずれて「次へ」が進まなくなる（2026-12-21 Museの報告）→ 中身の指紋が同じときだけ再開 */
function snapSig(si){ const t=JSON.stringify(APP.stages[si]||null); let h=0; for(let i=0;i<t.length;i++) h=(h*31+t.charCodeAt(i))|0; return h+":"+t.length; }
function snapSave(fn){ try{ if(S&&S.plan) sessionStorage.setItem(SNAPK, JSON.stringify({t:Date.now(),fn,S,sig:snapSig(S.si)})); }catch(e){} }
function snapClear(){ try{ sessionStorage.removeItem(SNAPK); }catch(e){} }
function snapWrap(){
  ["drawMap","drawSort","drawMatch","drawOrder","drawFlow","drawPick","drawType","drawTf"].forEach(n=>{
    const f=window[n]; if(typeof f!=="function"||f.__snap) return;
    const w=function(){ const r=f.apply(this,arguments); snapSave(n); return r; }; w.__snap=1; window[n]=w;
  });
  ["stageEnd","finalScreen","goTitle"].forEach(n=>{
    const f=window[n]; if(typeof f!=="function"||f.__snap) return;
    const w=function(){ snapClear(); return f.apply(this,arguments); }; w.__snap=1; window[n]=w;
  });
}
snapWrap();
function snapResume(d){
  snapWrap();
  const f=window[d.fn]; if(typeof f!=="function"||!APP.stages[d.S.si]||d.sig!==snapSig(d.S.si)) return false;
  S=d.S; header(); f(APP.stages[S.si]);
  const top=app.querySelector(".card");
  if(top){ const n=document.createElement("div"); n.className="small"; n.style.cssText="margin:0 0 8px;padding:6px 10px;border-radius:10px;background:#fff3d6;font-weight:700";
    n.innerHTML=`⏯ 前のつづきから再開したよ <button class="btn sub" style="display:inline-block;width:auto;margin:0 0 0 6px;padding:4px 10px;font-size:13px" onclick="snapClear();startRun([${S.si}])">最初からやり直す</button>`;
    top.insertBefore(n,top.firstChild); }
  toTop(); return true;
}
(function(){
  let d=null; try{ d=JSON.parse(sessionStorage.getItem(SNAPK)||"null"); }catch(e){}
  if(d&&d.S&&Date.now()-d.t<6*3600e3){
    const go=()=>{ if(!snapResume(d)){ snapClear(); let n=""; try{n=new URLSearchParams(location.search).get("stage")||"";}catch(e){} const i=n?APP.stages.findIndex(s=>s.name===n):-1; if(i>=0) startRun([i]); } };
    if(!window.ENGINE_OK) document.addEventListener("engine-ready",go,{once:true}); else go();
    return;
  }
  let n=""; try{n=new URLSearchParams(location.search).get("stage")||"";}catch(e){} if(!n) return; const i=APP.stages.findIndex(s=>s.name===n); if(i>=0) startRun([i]); })();
document.addEventListener("engine-ready",snapWrap);
