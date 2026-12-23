/* 正誤問題（tf）：選択肢が説明文。1つ／2つ／全て／誤りを選ぶ。app系エンジン（ドリル・総合テスト）で使う
   q: {q:"正しいものを2つえらぼう", opts:[文...], ans:[正解の番号...], exp:"説明"} */
(function(){
  if(typeof ICON==="undefined") return;
  ICON.tf="⭕"; KIND.tf="正誤問題"; if(typeof HOW!=="undefined") HOW.tf="説明文を読んで、正しいもの（または誤っているもの）をえらぼう。いくつえらぶかは、問題文をよく読もう。";
  var css=document.createElement("style");
  css.textContent=".opt.sel{border-color:#1d3557!important;background:#e8eef5!important}.opt.sel .mk{background:#1d3557;color:#fff}.tfq{font-weight:900;color:#d8452f}.tfx{margin:6px 0 0;padding-left:1.1em;font-size:14px}.rl{margin-top:10px;padding:10px 12px;border-radius:10px;background:#fff7e0;border:2px solid #f0b429;color:#3a2a00;font-weight:700;line-height:1.7}.rnext{margin:12px 0 4px;padding:10px 12px;border-radius:10px;background:#eef4fb;border:2px dashed #1d3557;font-size:14px;line-height:1.6}.rnext b{display:block;font-size:15px}.opt .tfw{display:block;margin-top:6px;font-size:13px;font-weight:600;line-height:1.5;color:#5a4a36;text-align:left}.fig{background:#fff;border:1px solid #e3dccd;border-radius:10px;padding:6px 4px;margin:6px 0 8px}.q .ask{display:block;margin-top:8px;color:#8a5a00}.rtag{display:inline-block;font-size:12px;font-weight:700;background:#1d3557;color:#fff;border-radius:99px;padding:2px 10px;margin-bottom:6px}";
  document.head.appendChild(css);
  function tfKey(q){ return q.q+"（"+q.opts.slice().sort().join("／").slice(0,160)+"）"; }
  /* 「誤っているものをえらぶ」問題：正解（緑）の文に ❌、ほかの正しい文に ⭕ がついて、色と印が逆に見えていた（2026-12-22 Museの報告） */
  function negQ(q){ return /誤っているもの|まちがっているもの/.test(q.q); }
  function whyText(q,j){ var w=q.why[j]; if(!negQ(q)) return w;
    var t=w.replace(/^[⭕❌] ?/,"").replace(/^(これがまちがい|これが誤り|正しい組み合わせ|正しい)。/,"");
    return q.ans.indexOf(j)>=0 ? "👉 これが誤り！ "+t : t ? "正しい文："+t : "正しい文。"; }
  function cur(){ var st=APP.stages[S.si]; return {st:st,q:st.qs[S.qs[S.qk]]}; }
  /* つながりリレー（st.relay）：ドリルでは順番どおりに出し、解説の下に次の問題への引きの一文（q.n）を出す。次の問題文や答えは見せない（2026-12-23 木野さん）。総合テストなどではふつうの正誤問題 */
  function relay(st){ return !!(st.relay&&APP.id&&/^(hanbai-)?drill-/.test(APP.id)); }
  window.playTf=function(st){ S.qs=relay(st)?st.qs.map(function(x,i){return i;}):st.chain&&window.chainOrder?chainOrder(st):shuffle(st.qs.map(function(x,i){return i;})); S.qk=0;
    /* グラフのステージ：図のある問題を先に出す（図のない問題から始まると、グラフが出ないように見える） */
    if(!relay(st)&&st.qs.some(function(q){return q.fig;})) S.qs=S.qs.filter(function(i){return st.qs[i].fig;}).concat(S.qs.filter(function(i){return !st.qs[i].fig;}));
    drawTf(st); };
  window.drawTf=function(st){
    var q=st.qs[S.qs[S.qk]]; S.po=shuffle(q.opts.map(function(x,i){return i;})); S.sel=[]; S.tfDone=false; S.tfMiss=false;
    var qr=window.HUBKIT&&HUBKIT.qrate?HUBKIT.qrate({game:st._game,sec:st._sec||st.name,q:tfKey(q),kind:"正誤"}):"";
    app.innerHTML='<div class="card"><div class="small">'+(S.qk+1)+' / '+st.qs.length+'</div>'+(relay(st)&&q.f?'<div class="rtag">'+q.f+'</div>':'')+
      (q.fig?'<div class="fig">'+q.fig+'</div>':'')+(q.img&&typeof pic==="function"?pic(q.img,q.cap):'')+'<div class="q">'+q.q.replace(/(正しいもの|誤っているもの|ではないもの|2つ|すべて)/g,'<span class="tfq">$1</span>')+'</div>'+qr+
      S.po.map(function(i,k){return '<button class="opt" id="f'+i+'" onclick="tfTog('+i+')"><span class="mk">'+MK[k]+'</span><span>'+q.opts[i]+'</span></button>';}).join("")+
      '<button class="btn main" id="tfGo" onclick="tfGo()" disabled>こたえる</button><div id="fb"></div></div>';
  };
  window.tfTog=function(i){
    if(S.tfDone) return; var q=cur().q;
    var single=q.ans.length===1&&!/すべて/.test(q.q);
    if(single) S.sel=[i]; else { var p=S.sel.indexOf(i); if(p>=0) S.sel.splice(p,1); else S.sel.push(i); }
    q.opts.forEach(function(x,j){ var b=document.getElementById("f"+j); if(b) b.classList.toggle("sel",S.sel.indexOf(j)>=0); });
    document.getElementById("tfGo").disabled=!S.sel.length;
  };
  window.tfGo=function(){
    var c=cur(), st=c.st, q=c.q; if(S.tfDone||!S.sel.length) return;
    if(S.tfMiss&&Date.now()-(S.tfAt||0)<500&&S.sel.join()===S.tfKeep) return; /* 「こたえる」の連打で2回目まで使ってしまわないように */
    S.tfDone=true;
    var ok=S.sel.length===q.ans.length&&S.sel.every(function(i){return q.ans.indexOf(i)>=0;});
    var key=tfKey(q);
    HUB.log({sec:st._sec||st.name,q:key,ans:S.sel.map(function(i){return q.opts[i];}).join(" ／ "),ok:ok,correct:q.ans.map(function(i){return q.opts[i];}).join(" ／ "),kind:"正誤"});
    var rec={si:S.si,q:q.q+"<br><span class='small'>"+q.opts.join("<br>")+"</span>",a:q.ans.map(function(i){return q.opts[i];}).join("<br>")};
    if(!ok&&!S.tfMiss){
      /* 1回目のまちがい：えらんだ中でちがうものだけ赤くして、もう1回えらばせる（正解はまだ見せない） */
      S.tfMiss=true; S.tfDone=false; S.tfAt=Date.now();
      var keep=[], red=0;
      S.sel.forEach(function(j){var b=document.getElementById("f"+j); if(!b) return;
        if(q.ans.indexOf(j)<0){ b.classList.remove("sel"); b.classList.add("ng","shake"); b.disabled=true; red++; }
        else keep.push(j); });
      S.sel=keep; S.tfKeep=keep.join(); document.getElementById("tfGo").disabled=!keep.length;
      document.getElementById("fb").innerHTML='<div class="fb bad">'+(red?'❌ 赤いものはちがうよ。'+(keep.length?'のこしたものはそのままで、':'')+'もう1回えらんでみよう！':'❌ えらんだものは合っているよ。でも、正しいものはまだほかにもある！ たりないものをえらぼう')+'</div>';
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
    document.getElementById("tfGo").style.display="none";
    var last=S.qk===st.qs.length-1;
    document.getElementById("fb").innerHTML='<div class="fb '+(ok?'good':'bad')+'">'+(ok?(S.tfMiss?'⭕ 2回目で正解！':'⭕ 正解！'):'❌ 正解は緑のもの')+(q.exp?'<div class="n">'+q.exp+'</div>':'')+'</div>'+
      (relay(st)&&!last&&q.n?'<div class="rnext"><b>🔗 '+q.n+'</b></div>':'')+(st.chain&&window.chainNext?chainNext(st,S.qs):'')+
      '<button class="btn main" onclick="'+(last?'stageEnd()':'S.qk++;drawTf(APP.stages[S.si])')+'">'+(last?'ステージ結果へ ▶':'次へ ▶')+'</button>';
    setTimeout(function(){var f=document.getElementById("fb"),b=f&&f.querySelector(".btn.main"); if(b||f) (b||f).scrollIntoView({behavior:"smooth",block:b?"end":"center"});},60);
  };
})();
