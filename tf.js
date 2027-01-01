/* 正誤問題（tf）：選択肢が説明文。1つ／2つ／全て／誤りを選ぶ。app系エンジン（ドリル・総合テスト）で使う
   q: {q:"正しいものを2つえらぼう", opts:[文...], ans:[正解の番号...], exp:"説明"}
   組み合わせ（q.m がある問題。2026-12-24 木野さん「門前町と寺社の組み合わせ」）：q.m＝左の言葉、opts＝右の言葉（余る誤答もふくむ）、ans[k]＝左 m[k] に合う opts の番号、mn＝下に出す注
   記述（q.choices がある問題。2026-12-24 木野さん「金肥は難問。記述問題」）：ドリルの「書いてみよう」と同じ形 {q, ans:[答え…], kana:[読み…], choices:[正解, 誤答…], exp} をまぜると、その問題だけ書いて答える */
(function(){
  if(typeof ICON==="undefined") return;
  ICON.tf="⭕"; KIND.tf="正誤問題"; if(typeof HOW!=="undefined") HOW.tf="説明文を読んで、正しいもの（または誤っているもの）をえらぼう。いくつえらぶかは、問題文をよく読もう。";
  var css=document.createElement("style");
  var NGX=window.NGX||"❌", NGT=window.NGT||String;   /* hubkit.js の印（グレーのバツ） */
  css.textContent=".opt.sel{border-color:#1d3557!important;background:#e8eef5!important}.opt.sel .mk{background:#1d3557;color:#fff}.tfq{font-weight:900;color:#1d3557}.tfx{margin:6px 0 0;padding-left:1.1em;font-size:14px}.rl{margin-top:10px;padding:10px 12px;border-radius:10px;background:#fff7e0;border:2px solid #f0b429;color:#3a2a00;font-weight:700;line-height:1.7}.rnext{margin:12px 0 4px;padding:10px 12px;border-radius:10px;background:#eef4fb;border:2px dashed #1d3557;font-size:14px;line-height:1.6}.rnext b{display:block;font-size:15px}.opt .tfw{display:block;margin-top:6px;font-size:13px;font-weight:600;line-height:1.5;color:#5a4a36;text-align:left}.fig{background:#fff;border:1px solid #e3dccd;border-radius:10px;padding:6px 4px;margin:6px 0 8px}.q .ask{display:block;margin-top:8px;color:#8a5a00}.tfm{display:grid;grid-template-columns:2fr 3fr;gap:10px;margin:12px 0;align-items:start}.tfm>div{display:grid;gap:8px}.tfm .opt{margin:0;width:100%;min-height:50px;padding:8px 10px;display:block;text-align:left}.tfm .opt .an{display:block;font-size:13px;line-height:1.4;margin-top:2px}.tfm .c0{background:#e3ecfa;border-color:#5b83c4}.tfm .c1{background:#fbecd2;border-color:#d19a3a}.tfm .c2{background:#f5e1ee;border-color:#b9689a}.tfm .c3{background:#dff0e4;border-color:#5a9a70}.tfm .c4{background:#e9e4f7;border-color:#8068b8}.tfm .on{box-shadow:0 0 0 3px #1d3557}.rtag{display:inline-block;font-size:12px;font-weight:700;background:#1d3557;color:#fff;border-radius:99px;padding:2px 10px;margin-bottom:6px}";
  document.head.appendChild(css);
  function tfKey(q){ return q.q+"（"+q.opts.slice().sort().join("／").slice(0,160)+"）"; }
  /* 「誤っているものをえらぶ」問題：正解の文に ❌、ほかの正しい文に ⭕ がついて、色と印が逆に見えていた（2026-12-22 Museの報告） */
  function negQ(q){ return /誤っているもの|まちがっているもの/.test(q.q); }
  function whyText(q,j){ var w=q.why[j]; if(!negQ(q)) return NGT(w);
    var t=w.replace(/^[⭕❌] ?/,"").replace(/^(これがまちがい|これが誤り|正しい組み合わせ|正しい)。/,"");
    return q.ans.indexOf(j)>=0 ? "👉 これが誤り！ "+t : t ? "正しい文："+t : "正しい文。"; }
  /* まちがえた選択肢のひとこと（2026-12-25 木野さん「それは乙巳の変をへて、大化の改新が始まった年だよ、とか解説したら？」）。2つ以上あるときは、どれの話かわかるように選択肢の頭をつける */
  function yoText(q,js){
    return js.map(function(j){ var t=q.yo&&q.yo[j], o=String(q.opts[j]).replace(/<[^>]+>/g,"");
      if(!t) return '<div>'+NGX+' 「'+(o.length>18?o.slice(0,16)+'…':o)+'」はちがうよ。</div>';
      var k=o.length>18?o.slice(0,16)+'…':o, named=/^「.+?」/.exec(o);
      return '<div style="margin-bottom:6px">'+NGX+' '+(js.length>1&&t.indexOf(o)<0&&!(named&&t.indexOf(named[0])>=0)?'「'+k+'」…':'')+t+'</div>'; }).join("");
  }
  /* 1つだけえらぶ問題か。「すべてえらぼう」は、正解が1つでも「こたえる」を残す（1つだとわかってしまうため） */
  function single(q){ return !q.m&&q.ans.length===1&&!/すべて/.test(q.q); }
  function cur(){ var st=APP.stages[S.si]; return {st:st,q:st.qs[S.qs[S.qk]]}; }
  /* つながりリレー（st.relay）：ドリルでは順番どおりに出し、解説の下に次の問題への引きの一文（q.n）を出す。次の問題文や答えは見せない（2026-12-23 木野さん）。総合テストなどではふつうの正誤問題 */
  function relay(st){ return !!(st.relay&&APP.id&&/^(hanbai-)?drill-/.test(APP.id)); }
  window.playTf=function(st){ S.qs=relay(st)?st.qs.map(function(x,i){return i;}):(window.byYear&&byYear(st,window.chainUnits?[].concat.apply([],chainUnits(st)):null))||(st.chain&&window.chainOrder?chainOrder(st):shuffle(st.qs.map(function(x,i){return i;}))); S.qk=0;
    /* グラフのステージ：図のある問題を先に出す（図のない問題から始まると、グラフが出ないように見える） */
    if(!relay(st)&&st.qs.some(function(q){return q.fig;})) S.qs=S.qs.filter(function(i){return st.qs[i].fig;}).concat(S.qs.filter(function(i){return !st.qs[i].fig;}));
    drawTf(st); };
  function pairsOf(q){ return q.m.map(function(x,k){return x+"＝"+q.opts[q.ans[k]];}); }
  function mDraw(){
    var q=cur().q, A=S.ma, done=S.tfDone;
    document.getElementById("tfm").innerHTML='<div>'+q.m.map(function(x,k){ var a=A[k];
        return '<button class="opt '+(done?(a===q.ans[k]?"ok":"ng"):(a>=0?"c"+k%5:"")+(S.mon===k?" on":""))+'" data-k="'+k+'" aria-pressed="'+(S.mon===k)+'" onclick="tfL('+k+')"'+(done?" disabled":"")+'>'+x+(a>=0?'<span class="an">'+(done&&a!==q.ans[k]?NGX+" ":"")+q.opts[a]+'</span>':"")+(done&&a!==q.ans[k]?'<span class="an">⭕ '+q.opts[q.ans[k]]+'</span>':"")+'</button>'; }).join("")+'</div><div>'+
      (done?q.ans.concat(S.po.filter(function(i){return q.ans.indexOf(i)<0;})):S.po).map(function(i){ var k=A.indexOf(i), r=q.ans.indexOf(i);
        return '<button class="opt '+(done?(r>=0?"ok":""):(k>=0?"c"+k%5:""))+'" data-i="'+i+'" onclick="tfR('+i+')"'+(done?" disabled":"")+'>'+q.opts[i]+(done&&q.why&&q.why[i]?'<span class="tfw">'+NGT(q.why[i])+'</span>':"")+'</button>'; }).join("")+'</div>';
    var go=document.getElementById("tfGo"); if(go) go.disabled=A.indexOf(-1)>=0;
  }
  window.tfL=function(k){ if(S.tfDone) return; S.mon=k; mDraw(); };
  window.tfR=function(i){ if(S.tfDone) return; var A=S.ma, was=A.indexOf(i);
    if(S.mon<0){ if(was>=0){ A[was]=-1; S.mon=was; mDraw(); } return; }
    if(was>=0) A[was]=-1;
    A[S.mon]=i; S.mon=A.indexOf(-1); mDraw(); };
  function mGo(){
    var c=cur(), st=c.st, q=c.q, A=S.ma; if(S.tfDone||A.indexOf(-1)>=0) return;
    var bad=q.ans.filter(function(a,k){return A[k]!==a;}).length, ok=!bad;
    HUB.log({sec:st._sec||st.name,q:tfKey(q),ans:q.m.map(function(x,k){return x+"＝"+q.opts[A[k]];}).join(" ／ "),ok:ok,correct:pairsOf(q).join(" ／ "),kind:"正誤"});
    if(!ok&&!S.tfMiss){   /* 1回目のまちがい：合っている組はのこして、ちがう組だけ選びなおす */
      S.tfMiss=true; S.ma=A.map(function(a,k){return a===q.ans[k]?a:-1;}); S.mon=S.ma.indexOf(-1); mDraw();
      document.getElementById("fb").innerHTML='<div class="fb bad">'+NGX+' '+bad+'組ちがうよ。'+(bad<q.m.length?'合っている組はのこしたから、':'')+'もう1回えらんでみよう！</div>'; return;
    }
    S.tfDone=true;
    if(ok&&!S.tfMiss) mark(true);
    else { S.total++; S.miss.push({si:S.si,q:q.q+"<br><span class='small'>"+q.m.join("・")+"</span>",a:pairsOf(q).join("<br>")}); header(); }
    stepDone(); mDraw(); finish(st,q,ok);
  }
  /* 記述がまざるステージ：書いて答える問題は「書いてみよう」の画面で出し、次の問題でこちらにもどる */
  var typeDraw=window.drawType;
  if(typeDraw) window.drawType=function(st){ if(st.type==="tf"&&!st.qs[S.qs[S.qk]].choices) return drawTf(st); return typeDraw(st); };
  window.drawTf=function(st){
    var q=st.qs[S.qs[S.qk]]; if(q.choices&&typeDraw) return typeDraw(st); S.po=shuffle(q.opts.map(function(x,i){return i;})); S.sel=[]; S.tfDone=false; S.tfMiss=false;
    var qr=window.HUBKIT&&HUBKIT.qrate?HUBKIT.qrate({game:st._game,sec:st._sec||st.name,q:tfKey(q),kind:"正誤"}):"";
    app.innerHTML='<div class="card"><div class="small">'+(S.qk+1)+' / '+st.qs.length+'</div>'+(relay(st)&&q.f?'<div class="rtag">'+q.f+'</div>':'')+
      (q.fig?'<div class="fig">'+q.fig+'</div>':'')+(q.img&&typeof pic==="function"?pic(q.img,q.cap):'')+'<div class="q">'+q.q.replace(/(正しいもの|誤っているもの|ではないもの)/g,'<span class="tfu">$1</span>').replace(/(2つ|すべて)/g,'<span class="tfq">$1</span>')+'</div>'+qr+
      (q.m?'<div class="small">左をえらんでから、右のあう言葉をえらぼう（右は'+(q.opts.length-q.m.length)+'つあまるよ）</div><div class="tfm" id="tfm"></div>'+(q.mn?'<div class="small">'+q.mn+'</div>':''):'')+(q.m?[]:S.po).map(function(i,k){return '<button class="opt" id="f'+i+'" onclick="tfTog('+i+')"><span class="mk">'+MK[k]+'</span><span>'+q.opts[i]+'</span></button>';}).join("")+
      (single(q)?'':'<button class="btn main" id="tfGo" onclick="tfGo()" disabled>こたえる</button>')+'<div id="fb"></div></div>';
    if(q.m){ S.ma=q.m.map(function(){return -1;}); S.mon=0; mDraw(); }
  };
  window.tfTog=function(i){
    if(S.tfDone) return; var q=cur().q;
    /* 1つだけえらぶ問題は、押したらすぐ判定（2026-12-25 木野さん「押したらすぐ判定」）。まちがえた直後の連打で、2回目まで使ってしまわないように少し待つ */
    if(single(q)){ if(S.tfMiss&&Date.now()-(S.tfAt||0)<500) return; S.sel=[i]; return tfGo(); }
    { var p=S.sel.indexOf(i); if(p>=0) S.sel.splice(p,1); else S.sel.push(i); }
    q.opts.forEach(function(x,j){ var b=document.getElementById("f"+j); if(b) b.classList.toggle("sel",S.sel.indexOf(j)>=0); });
    document.getElementById("tfGo").disabled=!S.sel.length;
  };
  window.tfGo=function(){
    if(cur().q.m) return mGo();
    var c=cur(), st=c.st, q=c.q; if(S.tfDone||!S.sel.length) return;
    if(S.tfMiss&&Date.now()-(S.tfAt||0)<500&&S.sel.join()===S.tfKeep) return; /* 「こたえる」の連打で2回目まで使ってしまわないように */
    S.tfDone=true;
    var ok=S.sel.length===q.ans.length&&S.sel.every(function(i){return q.ans.indexOf(i)>=0;});
    var key=tfKey(q);
    HUB.log({sec:st._sec||st.name,q:key,ans:S.sel.map(function(i){return q.opts[i];}).join(" ／ "),ok:ok,correct:q.ans.map(function(i){return q.opts[i];}).join(" ／ "),kind:"正誤"});
    var rec={si:S.si,q:q.q+"<br><span class='small'>"+q.opts.join("<br>")+"</span>",a:q.ans.map(function(i){return q.opts[i];}).join("<br>")};
    if(!ok&&!S.tfMiss){
      /* 1回目のまちがい：えらんだ中でちがうものを消し、それが何なのかを話して（q.yo。drills/hitokoto.py）、もう1回えらばせる（正解はまだ見せない） */
      S.tfMiss=true; S.tfDone=false; S.tfAt=Date.now();
      var keep=[], bad=[];
      S.sel.forEach(function(j){var b=document.getElementById("f"+j); if(!b) return;
        if(q.ans.indexOf(j)<0){ b.classList.remove("sel"); b.classList.add("ng","shake"); b.disabled=true; bad.push(j); }
        else keep.push(j); });
      S.sel=keep; S.tfKeep=keep.join(); if(!single(q)) document.getElementById("tfGo").disabled=!keep.length;
      document.getElementById("fb").innerHTML='<div class="fb bad">'+(bad.length?yoText(q,bad)+(keep.length?'のこしたものはそのままで、':'')+'もう1回えらんでみよう！':NGX+' えらんだものは合っているよ。でも、正しいものはまだほかにもある！ たりないものをえらぼう')+'</div>';
      if(window.HUBFBSEE) HUBFBSEE();
      return;
    }
    if(ok&&!S.tfMiss) mark(true);
    else { S.total++; S.miss.push(rec); header(); }
    stepDone();
    q.opts.forEach(function(x,j){ var b=document.getElementById("f"+j); if(!b) return; b.disabled=true;
      if(q.ans.indexOf(j)>=0) b.classList.add("ok"); else if(S.sel.indexOf(j)>=0) b.classList.add("ng"); b.classList.remove("sel","shake");
      /* 答えたあと、それぞれの選択肢がなぜ正しい・まちがいかを下に出す（えらばなかったものも読める。2026-12-21 Museの報告） */
      if(q.why&&q.why[j]&&!b.querySelector(".tfw")) (b.children[1]||b).insertAdjacentHTML("beforeend",'<span class="tfw">'+whyText(q,j)+'</span>');
      if(negQ(q)&&q.ans.indexOf(j)<0) b.classList.remove("ng"); });
    finish(st,q,ok);
  };
  function finish(st,q,ok){
    var go=document.getElementById("tfGo"); if(go) go.style.display="none";
    var last=S.qk===st.qs.length-1;
    document.getElementById("fb").innerHTML=(ok?'<div class="fb good">'+(S.tfMiss?'⭕ 2回目で正解！':'⭕ 正解！')+(q.exp?'<div class="n">'+q.exp+'</div>':'')+'</div>'
      :q.exp?'<div class="fb kai"><div class="n">'+q.exp+'</div></div>':'')+
      (relay(st)&&!last&&q.n?'<div class="rnext"><b>🔗 '+q.n+'</b></div>':'')+(st.chain&&window.chainNext?chainNext(st,S.qs):'')+
      '<button class="btn main" onclick="'+(last?'stageEnd()':'S.qk++;drawTf(APP.stages[S.si])')+'">'+(last?'ステージ結果へ ▶':'次へ ▶')+'</button>';
    setTimeout(function(){var f=document.getElementById("fb"),b=f&&f.querySelector(".btn.main"); if(b||f) (b||f).scrollIntoView({behavior:"smooth",block:q.m?"nearest":b?"end":"center"});},60);
  }
  /* 問題のむずかしさ（★。cats.js の HOSHI）を、問題文の上に出す。話の流れのステージ（nagare.js）では、分野の札に入る。仕分け・組み合わせ・ならべかえには出さない */
  function hoshi(q,type,st){ try{ var H=window.HOSHI, c=app.querySelector(".card .q"), t=app.querySelector(".rtag"); if(!H||!q||!c||app.querySelector(".hoshi")) return;
    var h=H.html(H.n(q,q._t||type,st.name),true); if(t) t.insertAdjacentHTML("beforeend","　"+h); else c.insertAdjacentHTML("beforebegin",'<div class="rtag hs">'+h+"</div>"); }catch(e){} }
  [["drawPick","pick"],["drawTf","tf"],["drawType","type"],["drawMap","map"]].forEach(function(x){ var f=window[x[0]]; if(f) window[x[0]]=function(st){ var r=f.apply(this,arguments); hoshi(x[1]==="map"?{}:cur().q,x[1],st); return r; }; });
  var rt=window.renderType; if(rt) window.renderType=function(st,q){ var r=rt.apply(this,arguments); hoshi(q,"type",st); return r; };
})();
