/* tools/port_nagare.py が作る（もとはゲーム館の nagare.js）。直接直さない */
/* 話の流れ（2026-12-23 木野さん）：ドリルの問題を、時代の話の順に並べたステージで出す。
   ・もとの問題（APP.stages）は動かさない。並べ方だけを drills/nagare/<時代>.txt に書き、build.py が APP.flow にする
     → 正答率・コイン・総合テスト・復習・全問チェック表のIDは、今までのまま。nagare の txt を消して build.py を走らせれば前の形に戻る
   ・言葉の問題は、えらぶ問題を1回目で正解したことがあれば、次からは書く問題になる
   ・?mae=1 をつけると、前のステージ一覧（見くらべる用） */
(function(){
  var PRM={}; try{ new URLSearchParams(location.search).forEach(function(v,k){ PRM[k]=v; }); }catch(e){}
  var FALL=[["seiji","🏯","政治"],["keizai","🌾","社会・経済"],["bunka","🎨","文化"],["gaikou","🌏","外交"]];
  var FTAG={}; FALL.forEach(function(f){ FTAG[f[0]]=f[1]+" "+f[2]; });
  var INTRO={pick:"言葉の問題を、ぜんぶ選択肢で出すよ。",type:"言葉の問題を、ぜんぶ書いて答えるよ。",tf:"文を読んで、正しいもの・誤っているものをえらぼう。"};
  /* 1つの形・1つの分野だけを集めた練習。link はゲームのステージへ */
  var HOWS=[["pick","🔍","言葉をえらぶ",function(d){return d.pick;}],["type","✍️","言葉を書く",function(d){return d.type;}],["tf","⭕","正しい文をえらぶ",function(d){return d.one&&d.one._t==="tf";}],["odd","🕵️","まちがいさがし・なかまはずれ"],["map","🗾","地図"],
    ["sort","🗂","仕分け"],["match","🧩","組み合わせ（ペア）"],["order","⏳","ならべかえ・どっちが先？"],["photo","🖼","写真を見て答える"]];
  /* 一覧の見出し（2026-12-23 木野さん「飛鳥ドリルって名前やめて飛鳥時代にして」） */
  var ERANAME={genshi:"原始・古墳時代",asuka:"飛鳥時代",nara:"奈良時代",heian:"平安時代",kamakura:"鎌倉時代",muromachi:"室町時代",azuchi:"安土・桃山時代",edo1:"江戸時代（前期）",edo2:"江戸時代（中期）",bakumatsu:"江戸時代（幕末）",meiji:"明治時代",taisho:"大正時代",showa1:"昭和時代（戦前・戦中）",showa2:"昭和時代（戦後）"};
  /* 1ステージは10問くらい（2026-12-25 木野さん「1ステージ、41問は多くない？疲れちゃうよ」）。
     話の流れは txt を分けた。解き方・分野の問題は、15問からは時代の順のまま 4〜14問くらいずつに、話の流れのステージの切れ目だけで分ける（同日 木野さん「いい感じのタイミングで分けてくれ」「話の途中で切りたくないなぁ」）。数が目安から外れても、話の途中では切らない。名前は「解き方：言葉をえらぶ ②」 */
  var MAXQ=14, MINQ=4, NO="①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳";
  function split(a){ var N=a.length; if(N<=MAXQ) return null; var E=[0], B={0:[0,-1]};
    for(var j=1;j<=N;j++) if(j===N||a[j].s!==a[j-1].s) E.push(j); /* 切ってよいのは、話の変わり目だけ */
    E.slice(1).forEach(function(j){ E.forEach(function(i){ if(i>=j) return; var n=j-i, c=B[i][0]+(n-10)*(n-10)+(n<MINQ||n>MAXQ?20:0); if(!B[j]||c<B[j][0]) B[j]=[c,i]; }); });
    var out=[]; for(j=N;j>0;j=B[j][1]) out.unshift(a.slice(B[j][1],j)); return out.length>1?out:null; }
  function partName(a){ var L=[]; a.forEach(function(d){ if(L.indexOf(d.s)<0) L.push(d.s); }); return L.length>2?L[0]+" 〜 "+L[L.length-1]:L.join("／"); }
  function parts(name,a){ var P=split(a); return P&&P.map(function(x,i){ return {stage:name+" "+NO[i],label:NO[i]+" "+partName(x),n:x.length}; }); }
  /* 2026-12-25 に2つに分けた話の流れ：新しい名前 → 前の名前。2つめ（SECOND）は、前の番号では1つめと同じ */
  var PREV={"日本らしい文化と文学":"日本らしい文化と極楽へのねがい","貴族のくらしと極楽へのねがい":"日本らしい文化と極楽へのねがい","農民の苦しみと土地のきまり":"農民のくらしと税","幕府の役職と大名への決まり":"天下分け目と江戸幕府","開いていた4つの窓口":"鎖国への道","人と荷物をはこぶ道と船":"道・船・町のにぎわい","大きな町のにぎわいと商人":"道・船・町のにぎわい",
    "黒船と開国":"開国と条約","貿易の約束と不平等な条約":"開国と条約","貿易が始まった！":"貿易が始まって、くらしは？","ものの値段と人々のくらし":"貿易が始まって、くらしは？","ゆれる幕府と反対する人々":"ゆれる幕府と薩長同盟","ライバルの藩が手を結ぶまで":"ゆれる幕府と薩長同盟",
    "強い国づくりと西洋風のくらし":"新しい国づくり","「国会を開け！」の声":"国会と憲法への道","憲法と国会ができるまで":"国会と憲法への道","大国ロシアとの戦い":"日露戦争と韓国併合","韓国併合と条約改正の達成":"日露戦争と韓国併合"};
  var SECOND=["貴族のくらしと極楽へのねがい","農民の苦しみと土地のきまり","幕府の役職と大名への決まり","開いていた4つの窓口","大きな町のにぎわいと商人","貿易の約束と不平等な条約","ものの値段と人々のくらし","ライバルの藩が手を結ぶまで","強い国づくりと西洋風のくらし","憲法と国会ができるまで","韓国併合と条約改正の達成"];
  window.NAGARE_PREV=PREV;
  /* ベストは、ステージの名前で入れる（番号だと、ステージを分けたときにずれる）。前の記録は番号で入っているので、名前がなければ分ける前の番号（_o）で読む */
  function oldNo(st){ var k=0; st.forEach(function(s,i){ if(SECOND.indexOf(s.name)>=0) k++; s._o=i-k; }); }
  function bestOf(b,s){ return b[s.name]!=null?b[s.name]:s._o!=null?b[s._o]:null; }
  var RAW=null, OLD=null, ALL=[];
  /* template.html が const APP のすぐあとで呼ぶ。話の流れの一覧を使うときは true */
  window.NAGARE_SETUP=function(APP){
    if(!APP.flow||PRM.mae) return false;
    var old=OLD=APP.stages;
    /* 販売版：記録のゲーム名は分野ごと（hanbai-drill-<時代>-<分野>）。ステージごとに持たせる */
    var DF=String(APP.id).replace(/^hanbai-/,"")+".html";
    old.forEach(function(s){ var c=window.CATS?CATS.catOf(DF,s.name):""; s._game=APP.id+(c?"-"+c:""); });
    if(PRM.stage&&old.some(function(s){return s.name===PRM.stage&&!s.relay&&s.type!=="map"&&!/^🔥/.test(s.name);})&&!APP.flow.some(function(s){return s.name===PRM.stage||s.keep===PRM.stage;})) return false; /* 前のステージへのリンク */
    function pick(p,t){ return Object.assign({},old[p[0]].qs[p[1]],{_t:t||old[p[0]].type,_game:old[p[0]]._game,_sec:old[p[0]]._sec||old[p[0]].name}); }
    var id=0;
    RAW=APP.flow.filter(function(f){return !f.keep;}).map(function(f,a){
      var src=f.src.map(function(d,b){ var o={f:FTAG[d.c],c:d.c,nx:d.n||"",id:a*1000+b,w:d.w,s:f.name};
        if(d.p) o.pick=pick(d.p); if(d.t) o.type=pick(d.t); if(d.r) o.one=pick(d.r); return o; });
      return {type:"mix",name:f.name,icon:f.icon,intro:f.intro,q:"",src:src,chain:[],qs:src.map(function(d){return d.one||d.pick||d.type;})}; });
    var one=function(re){ return old.filter(re); }, k=0; ALL=[];
    var mid=APP.flow.map(function(f,a){ if(!f.keep){ ALL=ALL.concat(RAW[k].src); return RAW[k++]; }
      var st=old.filter(function(s){return s.name===f.keep;})[0], si=old.indexOf(st);
      /* そのまま残したステージの問題も、分野・解き方の練習には入れる */
      if(FTAG[f.c]) ALL=ALL.concat(st.qs.map(function(q,b){ return {f:FTAG[f.c],c:f.c,nx:"",id:1e6+a*1000+b,s:f.keep,one:pick([si,b])}; }));
      return st; });
    APP.stages=one(function(s){return s.relay;}).concat(mid,one(function(s){return s.type==="map";}),one(function(s){return /^🔥/.test(s.name);}));
    APP.stages.forEach(function(s){ if(s.relay) s.icon="🔗"; else if(/^🔥/.test(s.name)) s.icon="🔥"; }); oldNo(APP.stages);
    APP.id+="-nagare"; APP.title=ERANAME[String(APP.id).replace(/^(hanbai-)?drill-|-nagare$/g,"")]||APP.title.replace(" 分野別ドリル",""); document.title=APP.title; /* 画面に出る名前だけ。記録の題（HUB の TITLE）はそのまま（2026-12-23 木野さん） */
    var c=/^(分野|解き方)：/.exec(PRM.stage||"")&&PRM.stage; if(c) APP.stages.push(setStage(c));
    return true;
  };
  function all(){ return ALL; }
  function setStage(full){ var no=NO.indexOf(full.slice(-1)), name=no<0?full:full.slice(0,-2), f=FALL.filter(function(x){return name==="分野："+x[2];})[0], h=HOWS.filter(function(x){return name==="解き方："+x[2];})[0], src, force="", intro;
    if(f){ src=all().filter(function(d){return d.c===f[0];}); intro=f[2]+"の問題を、時代の順に集めたよ。"; }
    else { src=all().filter(h[3]); intro=INTRO[h[0]]; force=h[0]==="tf"?"":h[0]; }
    var P=no<0?null:split(src), next="", nextL="";
    if(P&&P[no]){ if(P[no+1]){ next=name+" "+NO[no+1]; nextL=NO[no+1]+" "+partName(P[no+1]); } src=P[no]; intro="「"+partName(src)+"」の問題だよ。"; } else full=name;
    return {type:"mix",field:1,next:next,nextL:nextL,name:full,icon:(f||h)[1],intro:intro,q:"",chain:[],src:src,force:force,qs:src.map(function(d){return d.one||d.pick||d.type;})}; }
  /* ゲームのステージも、解き方ごとに入れる（2026-12-24 木野さん「それは解き方で選ぶ　でいいじゃん？」→「ゲームで遊ぶ」はなくした）。
     どのステージも、かならずどれか1つの解き方に入る。記録はゲームのまま続く */
  function kindOf(name,si){ var t=si[0];
    if(t==="sort"||t==="match"||t==="map") return t; if(t==="order"||t==="flow"||t==="pick2") return "order"; if(si[1]) return "photo";
    if(/^地図で/.test(name)) return "map"; if(/まちがいさがし|なかまはずれ|^ほんとはどっち/.test(name)) return "odd"; return /^type/.test(t)?"type":"pick"; }
  /* ステージに分かれていない四択のゲーム（cats.js にない） */
  var WHOLE={kamakura:[["kamakura-yontaku.html?r=kamakura","鎌倉 四択クイズ"],["kamakura-gyakubiki.html?r=kamakura","鎌倉 逆引き三択"]],muromachi:[["kamakura-yontaku.html?r=muromachi","室町 四択クイズ"],["kamakura-gyakubiki.html?r=muromachi","室町 逆引き三択"]]};
  /* 同じ名前のステージが並ぶとき、見分けるために小さく出す名前 */
  var GNAME={"kamakura-bunka.html":"新仏教と文化","kamakura-bushi.html":"武士の世のはじまり","edo-roju.html":"老中への道","roju-junban.html":"人物ならべ","edo-bunka.html":"江戸の文化","azuchi.html":"天下統一への道"};
  function gameLinks(k,era){ var out=[]; if(!window.CATS||!window.STINFO) return out;
    Object.keys(CATS.map).forEach(function(f){ if(/^drill-/.test(f)||!STINFO[f]) return; CATS.map[f].forEach(function(x){ var si=STINFO[f][x[0]]; if(!si||(x[2]||NAGARE_ERA[f])!==era) return;
      var c=CATS.info(x[1])||{}; if(kindOf(x[0],si)===k) out.push([f+"?cat="+x[1]+"&stage="+encodeURIComponent(x[0]),x[0],c.icon||"📖",c.name||"",f]); }); });
    if(k==="pick") (WHOLE[era]||[]).forEach(function(x){ out.push([x[0],x[1],"📖","",""]); });
    return out.map(function(x){ var same=(k==="map"&&x[1]==="地図でさがせ！")||out.filter(function(y){return y[1]===x[1];}).length>1; return [x[0],x[1],x[2],same&&GNAME[x[4]]||x[3]]; }); }
  /* ドリルの問題だけを集めた行の名前（ゲームのステージといっしょに並べるとき） */
  var OWN={pick:"この時代の言葉ぜんぶ",type:"この時代の言葉ぜんぶ"};
  /* ステージのむずかしさ（★。cats.js の HOSHI）：言葉の問題は、えらぶ形の点で数える */
  function hoshiOf(s){ var H=window.HOSHI; if(!H) return 0; if(s.type==="map") return 2;
    return H.stage(s.src?s.src.map(function(d){ var q=d.one||d.pick||d.type; return [q,q._t]; }):(s.qs||[]).map(function(q){ return [q,s.type]; }),s.name); }
  /* ホームのカラム（index.html の見本）用：その時代の一覧の中身。A は HUBKIT.loadApp の返り値 */
  window.NAGARE_LIST=function(A,era){
    var t=document.title, APP={id:A.game,title:"",stages:A.stages.slice(),flow:A.flow};
    if(!NAGARE_SETUP(APP)) return null; document.title=t;
    var n=function(s){ return s.type==="sort"||(s.type==="order"&&s.items)?s.items.length:s.type==="match"?s.pairs.length:s.qs.filter(function(q){return !q.off;}).length; };
    var mp=APP.stages.filter(function(s){return s.type==="map";})[0];
    return {name:ERANAME[era],
      flow:APP.stages.map(function(s){ return {name:s.name,label:s.name.replace(/^🔥/,""),icon:s.icon||(s.type==="map"?"🗾":"📖"),n:n(s),o:s._o,s:hoshiOf(s),tags:s.src?FALL.filter(function(f){return s.src.some(function(d){return d.c===f[0];});}).map(function(f){return f[1]+" "+f[2];}):[]}; }),
      how:HOWS.map(function(h){ /* n：ドリルの問題の数（stage で開く）。links：ゲームのステージ */
        var m=h[3]?ALL.filter(h[3]).length:h[0]==="map"&&mp?n(mp):0; return {parts:h[3]?parts("解き方："+h[2],ALL.filter(h[3])):null,id:h[0],icon:h[1],name:h[2],n:m,stage:m?h[3]?"解き方："+h[2]:mp.name:"",own:m?OWN[h[0]]||(h[3]?h[2]:mp.name):"",links:gameLinks(h[0],era)}; }).filter(function(h){return h.n||h.links.length;}),
      field:FALL.map(function(f){ return {parts:parts("分野："+f[2],ALL.filter(function(d){return d.c===f[0];})),id:f[0],icon:f[1],name:f[2],n:ALL.filter(function(d){return d.c===f[0];}).length,stage:"分野："+f[2]}; }).filter(function(f){return f.n;})};
  };
  /* template.html・tf.js の関数がそろったあとに1回だけ動かす */
  window.NAGARE_START=function(){
    ICON.mix="📖"; KIND.mix="話の順に（えらぶ → 次からは書く）"; HOW.mix="話の順に問題が出るよ。言葉の問題は、1回目で正解したら、次に遊ぶときは書く問題になるよ。";
    var DRAW={pick:drawPick,type:drawType,tf:drawTf,map:drawMap}, RT=renderType, KEYS=stageKeys, LOG=HUB.log, NEXT=chainNext, PLAY=play, QR0=QR, END=stageEnd;
    var FN={pick:"drawPick",type:"drawType",tf:"drawTf",map:"drawMap"};
    function hkey(q){ return KEYS(Object.assign({type:q._t,_game:q._game,_sec:q._sec,q:"",qs:[q]}))[0][0]; }
    function rev(){ try{ return JSON.parse(localStorage.getItem("hanbai-review:"+((JSON.parse(localStorage.getItem("hanbai-user")||"null")||{}).email||""))||"{}")||{}; }catch(e){ return {}; } }
    function choose(st,d,o){ if(d.one) return d.one; if(!d.pick||!d.type) return d.pick||d.type; if(st.force) return d[st.force];
      var x=o[hkey(d.pick)], y=o[hkey(d.type)]; return (x&&x.fn>x.fmiss)||y?d.type:d.pick; }
    /* mx：この回に出す形（pick/type/one）。はじめに決めて S に入れ、再読み込みしても同じ問題から続ける */
    function pickMx(st){ var o=rev(); return st.src.map(function(d){ var q=choose(st,d,o); return q===d.one?"one":q===d.type?"type":"pick"; }); }
    function build(st,mx){ st.qs=st.src.map(function(d,i){ return Object.assign({},d[mx[i]],{_f:d.f,_id:d.id,_nx:d.nx}); }); st._mx=mx.join(); }
    function mix(){ var st=typeof S!=="undefined"&&S&&APP.stages[S.si]; return st&&st.type==="mix"?st:null; }
    function tag(q){ var t=app.querySelector(".rtag"), c=app.querySelector(".card .q"); if(t&&t.classList.contains("hs")){ t.classList.remove("hs"); t.insertAdjacentHTML("afterbegin",q._f+"　"); } /* ★（tf.js）の札に、分野も入れる */
      else if(c&&!t) c.insertAdjacentHTML("beforebegin",'<div class="rtag">'+q._f+"</div>"); }
    function drawAny(kind){ return function(st){ if(st.type!=="mix") return DRAW[kind](st);
      if(S.mx&&st._mx!==S.mx.join()) build(st,S.mx);
      var q=st.qs[S.qs[S.qk]]; S.mq=S.qs;
      Object.defineProperty(st,"_sec",{value:q._sec,writable:true,configurable:true,enumerable:false}); /* 記録は、もとのステージ名で続ける */ st._game=q._game;
      DRAW[q._t](st); tag(q); }; }
    Object.keys(FN).forEach(function(k){ window[FN[k]]=drawAny(k); });
    window.renderType=function(st,q,msg){ RT(st,q,msg); if(st.type==="mix") tag(q); };
    window.chainNext=function(st,o){ if(st.type!=="mix") return NEXT(st,o); var a=st.qs[o[S.qk]], b=st.qs[o[S.qk+1]];
      return b&&a._nx&&b._id===a._id+1?'<div class="rnext"><b>🔗 '+a._nx+"</b></div>":""; };
    HUB.log=function(o){ var st=mix(); if(st){ o=Object.assign({},o,{sec:st._sec}); seen(st.name); } else if(S&&APP.stages[S.si]) seen(APP.stages[S.si].name); return LOG.call(HUB,o); };
    /* ホームのカードの「あそんだ」 */
    function seen(n){ try{ var k="hanbai-nagare:"+((JSON.parse(localStorage.getItem("hanbai-user")||"null")||{}).email||""), o=JSON.parse(localStorage.getItem(k)||"{}"), f=GAME_ID+"|"+n; if(!o[f]){ o[f]=1; localStorage.setItem(k,JSON.stringify(o)); } }catch(e){} }
    window.stageKeys=function(st){ if(st.type!=="mix") return KEYS(st); var o=rev(); return st.src.map(function(d){ return [hkey(choose(st,d,o))]; }); };
    window.play=function(){ var st=APP.stages[S.si]; if(st.type!=="mix") return PLAY();
      S.mx=pickMx(st); S.fld=st.field?st.name:""; build(st,S.mx); S.qs=st.qs.map(function(x,i){return i;}); S.qk=0; S.count=st.qs.length; window.drawPick(st); toTop(); };
    window.stageEnd=function(){ var i=S.si, n=APP.stages[i+1], c=APP.stages[i], v=bestOf(G.best,c), o=G.best[i];
      if(v==null) delete G.best[i]; else G.best[i]=v;
      END(); G.best[c.name]=G.best[i]; if(o==null) delete G.best[i]; else G.best[i]=o; saveBest(); /* 番号の方は、前の記録のまま残す */
      if(c.next) app.querySelector(".btn.sub").insertAdjacentHTML("beforebegin",'<button class="btn main" onclick="playSet(\''+c.next+"')\">次の「"+c.nextL+"」へ ▶</button>");
      if(n&&(n.field||c.field)) document.querySelectorAll('#app button[onclick^="S.plan.push"]').forEach(function(b){b.remove();}); };
    window.playSet=function(name){ var i=APP.stages.findIndex(function(s){return s.field;}), st=setStage(name); if(i<0) i=APP.stages.push(st)-1; else APP.stages[i]=st; startRun([i]); };
    var ERA=window.ERA;
    function links(k){ return gameLinks(k,ERA).map(function(x){ return [x[0]+"&ret="+GAME_ID+".html",x[1],x[2],x[3]]; }); }
    function own(h){ var m=APP.stages.filter(function(s){return s.type==="map";})[0]; return h[3]?all().filter(h[3]).length:h[0]==="map"&&m?countOf(m):0; }
    /* 分けた問題の一覧（1つ10問くらい） */
    function partBtns(P,ic){ return P.map(function(p){ var b=G.best[p.stage]; return '<button class="stagebtn" onclick="playSet(\''+p.stage+'\')"><span class="ic">'+ic+'</span><span><span class="small">'+p.n+"問</span><br>"+p.label+'</span><span class="st">'+(b!=null?"ベスト "+b+"%":"")+"</span></button>"; }).join(""); }
    function pickPage(t,h){ S=null; header(); app.innerHTML='<div class="card"><h1>'+t+'</h1><p class="small">やりたいステージをえらぼう</p>'+h+'<button class="btn sub" onclick="goTitle()">↩️ ステージ一覧にもどる</button></div>'; toTop(); }
    function fieldParts(f){ return parts("分野："+f[2],all().filter(function(d){return d.c===f[0];})); }
    window.playField=function(k){ var f=FALL.filter(function(x){return x[0]===k;})[0], P=fieldParts(f); if(P) pickPage(f[1]+" "+f[2],partBtns(P,f[1])); else playSet("分野："+f[2]); };
    window.playHow=function(k,go){ var h=HOWS.filter(function(x){return x[0]===k;})[0], L=links(k), n=own(h), P=h[3]&&parts("解き方："+h[2],all().filter(h[3]));
      if(!P&&(go||!L.length)) return h[3]?playSet("解き方："+h[2]):startRun([APP.stages.findIndex(function(s){return s.type==="map";})]);
      pickPage(h[1]+" "+h[2],(P?partBtns(P,h[1]):n?'<button class="stagebtn" onclick="playHow(\''+k+'\',1)"><span class="ic">'+h[1]+'</span><span><span class="small">'+n+"問</span><br>"+(OWN[k]||(h[3]?h[2]:"地図でさがせ！"))+"</span></button>":"")+L.map(function(x){ return '<a class="stagebtn" style="text-decoration:none;color:inherit" href="'+x[0].replace(/&/g,"&amp;")+'"><span class="ic">'+x[2]+"</span><span>"+(x[3]?'<span class="small">'+x[3]+"</span><br>":"")+x[1]+"</span></a>"; }).join("")); };
    window.goTitle=function(){ S=null; var i=APP.stages.findIndex(function(s){return s.field;}); if(i>=0) APP.stages.splice(i,1); header();
      var head=function(t){ return '<div style="font-weight:800;margin-top:18px">'+t+"</div>"; };
      var chips=function(s){ return s.src?FALL.filter(function(f){return s.src.some(function(d){return d.c===f[0];});}).map(function(f){return '<span class="rtag" style="margin:4px 4px 0 0;font-size:11px">'+f[1]+" "+f[2]+"</span>";}).join(""):""; };
      var grid=function(a){ return '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px">'+a.map(function(x){ return '<button class="stagebtn" style="margin:0;padding:10px" onclick="'+x[0]+'"><span class="ic">'+x[1]+'</span><span style="line-height:1.35">'+x[2]+'<br><span class="small">'+x[3]+"</span></span></button>"; }).join("")+"</div>"; };
      var A=all();
      app.innerHTML='<div class="card"><h1>'+APP.title+"</h1>"+(earnBadge(APP.stages)?'<div class="small">'+earnBadge(APP.stages)+"　きょう、1回目で正解するとコインがもらえる問題の数</div>":"")+
        head("📚 話の流れで選ぶ")+APP.stages.map(function(s,i){ var b=earnBadge([s]); return '<button class="stagebtn" onclick="startRun(['+i+'])"><span class="ic">'+icOf(s)+'</span><span><span class="small">'+countOf(s)+"問　"+(window.HOSHI?HOSHI.html(hoshiOf(s)):"")+"</span><br>"+nmOf(s)+"<br>"+chips(s)+'</span><span class="st">'+(bestOf(G.best,s)!=null?"ベスト "+bestOf(G.best,s)+"%":"")+(b?"<br>"+b:"")+"</span></button>"; }).join("")+
        head("✏️ 解き方で選ぶ")+grid(HOWS.map(function(h){ var n=own(h), l=links(h[0]).length, P=h[3]&&parts("",all().filter(h[3])); if(P){ l+=P.length; n=0; } return n||l?["playHow('"+h[0]+"')",h[1],h[2],(n?n+"問":"")+(n&&l?" ＋ ":"")+(l?l+"ステージ":"")]:null; }).filter(Boolean))+
        head("🏷 分野で選ぶ")+grid(FALL.map(function(f){ var n=A.filter(function(d){return d.c===f[0];}).length; var P=fieldParts(f); return n?["playField('"+f[0]+"')",f[1],f[2],P?P.length+"ステージ":n+"問"]:null; }).filter(Boolean))+
        '<p class="small" style="margin-top:14px">1回目で正解した問題の割合が「正答率」だよ。まちがえたところは最後にまとめて復習できるよ。</p>'+(APP.credits?'<details class="credits"><summary>🖼 画像の出典</summary><ul>'+APP.credits.map(function(c){return "<li>"+c+"</li>";}).join("")+"</ul></details>":"")+"</div>"; };
    var SIG=snapSig; window.snapSig=function(si){ var st=APP.stages[si]; return st&&st.type==="mix"?st.name+"|"+st.src.map(function(d){return JSON.stringify(d.one||d.pick||d.type).length;}).join():SIG(si); };
    var snap=null; try{ snap=JSON.parse(sessionStorage.getItem(SNAPK)||"null"); }catch(e){}
    if(snap&&snap.S&&snap.S.fld){ var fi=APP.stages.findIndex(function(s){return s.field;}); APP.stages[fi<0?APP.stages.length:fi]=setStage(snap.S.fld); } /* 「次の②へ」で進んだあとの再読み込みでも、②の続きから */
    snapWrap();
    var first=function(){ if(!S&&!app.children.length) goTitle(); };
    if(!snap) first(); else document.addEventListener("engine-ready",function(){ setTimeout(first,0); });
  };
  window.NAGARE_ERA={"genshi-kuni.html":"genshi","asuka-kuni.html":"asuka","nara-miyako.html":"nara","heian-emaki.html":"heian","kamakura-bushi.html":"kamakura","kamakura-bunka.html":"kamakura","muromachi-shiwake.html":"muromachi","azuchi.html":"azuchi","edo-shonin.html":"edo1","edo-roju.html":"edo2","edo-bunka.html":"edo2","roju-junban.html":"edo2","kurofune.html":"bakumatsu","meiji-kindai.html":"meiji","taisho-demo.html":"taisho","showa1-sensou.html":"showa1","showa2-sengo.html":"showa2"};
})();
