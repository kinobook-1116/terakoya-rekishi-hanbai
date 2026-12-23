/* まぜて出題（2026-12-23 木野さん。もとはゲーム館の sougou.html?mode=mix|nigate&go=1）：
     play.html?mix=mix&era=asuka,nara&n=5     … ランダム
     play.html?mix=nigate&era=asuka,nara&n=5  … 苦手だけ（1回目の正答率が80%に届いていない問題）
   えらんだ時代から1問ずつ出し、最後にまとめて結果を出す。出せるのは、その人が遊べる時代だけ（GAS が決める）。
   1日に新しく開ける回数をむだに使わないように、要る時代の問題だけを受けとる。
   記録は、もとの時代・分野・ステージの問題として残る（正答率・復習・コインが続く）。
   難問・地図・写真の問題は出さない */
window.MIX = (function () {
  var P = {}; try { new URLSearchParams(location.search).forEach(function (v, k) { P[k] = v; }); } catch (e) { }
  var KIND = P.mix === "mix" || P.mix === "nigate" ? P.mix : "", N = [5, 10, 15].indexOf(+P.n) >= 0 ? +P.n : 5, LINE = 0.8;
  var ERAS = (P.era || "").split(",").filter(function (e, i, a) { return /^[a-z0-9]+$/.test(e) && a.indexOf(e) === i; });
  var HOME = "index.html", C = window.CATS, GET = null, few = 0;
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function leave() { if (window.HUBRET) HUBRET.setRet(); location.href = HOME; }

  /* ---------- 問題を集める ---------- */
  function poolOf(A, era) {
    var out = [];
    A.stages.forEach(function (st) {
      if (["pick", "type", "tf"].indexOf(st.type) < 0 || !st.qs) return;
      var cat = C ? C.catOf("drill-" + era + ".html", st.name) : ""; if (cat === "nanmon") return;
      var info = cat && C.info(cat), gid = A.id + (cat ? "-" + cat : ""), title = cat ? A.title.replace("分野別ドリル", info.name + "ドリル") : A.title;
      var head = "【" + A.title.replace(/ ?分野別ドリル$/, "") + (info && cat !== "sougou" ? "・" + info.name : "") + "】";
      st.qs.forEach(function (q) {
        if (q.off || q.img) return;
        var one = Object.assign({}, st, { name: head + st.name, qs: [q], _all: st.qs, _game: gid, _sec: st._sec || st.name, _title: title, relay: false, chain: null });
        var ans = st.type === "pick" ? q.opts && q.opts[q.ans] : st.type === "type" ? q.ans && q.ans[0] : "";
        /* 記録の key は、もとのステージの問題全部を見て決まる（同じ問題文が2つあるときは、選択肢もつく） */
        out.push({ era: era, cat: cat, st: one, ans: String(ans || "").replace(/（[^）]*）$/, ""), key: function () { return HUBKIT.stageKeys(gid, st)[st.qs.indexOf(q)] || []; } });
      });
    });
    return out;
  }
  /* ランダム：時代をかたよりなく回し、時代の中では分野→問題の順にくじを引く。同じ答えは1回だけ */
  function pickMix(pool) {
    var bag = {}, out = [], used = {}, es = [];
    pool.forEach(function (x) { var b = bag[x.era] = bag[x.era] || {}; (b[x.cat] = b[x.cat] || []).push(x); });
    Object.keys(bag).forEach(function (e) { Object.keys(bag[e]).forEach(function (c) { bag[e][c] = shuffle(bag[e][c]); }); });
    function cats(e) { return Object.keys(bag[e]).filter(function (c) { return bag[e][c].length; }); }
    while (out.length < N) {
      if (!es.length) es = shuffle(Object.keys(bag).filter(function (e) { return cats(e).length; }));
      if (!es.length) break;
      var e = es.pop(), cs;
      while ((cs = cats(e)).length) { var x = bag[e][shuffle(cs)[0]].pop(); if (x.ans && used[x.ans]) continue; used[x.ans] = 1; out.push(x); break; }
    }
    return shuffle(out);
  }
  /* 苦手な問題の key → 時代（この端末の記録から） */
  function weak() {
    var all = HUBKIT.lists().all, o = {};
    Object.keys(all).forEach(function (k) {
      var m = /^hanbai-drill-([a-z0-9]+)(?:-[a-z]+)?\|/.exec(k), x = all[k];
      if (m && ERAS.indexOf(m[1]) >= 0 && x.fn && Math.max(0, x.fn - (x.fmiss || 0)) / x.fn < LINE) o[k] = m[1];
    });
    return o;
  }

  /* 1回分の問題を作る。返り値は play-loader.js の getEra と同じ形（app か、読めなかったわけ） */
  function build(kind) {
    var w = kind === "nigate" ? weak() : null, want;
    if (w) want = ERAS.filter(function (e) { return Object.keys(w).some(function (k) { return w[k] === e; }); });
    else want = shuffle(ERAS).slice(0, N);
    if (!want.length) return Promise.resolve({ ok: true, none: true });
    return Promise.all(want.map(GET)).then(function (rs) {
      var good = rs.filter(function (j) { return j && j.ok; }); if (!good.length) return rs[0];
      var pool = []; rs.forEach(function (j, i) { if (j && j.ok) pool = pool.concat(poolOf(j.app, want[i])); });
      var got = w ? shuffle(pool.filter(function (x) { return x.key().some(function (k) { return w[k]; }); })).slice(0, N) : pickMix(pool);
      if (!got.length) { var bad = rs.filter(function (j) { return !j || !j.ok; })[0]; return bad || { ok: true, none: true }; }
      few = w && got.length < N ? got.length : 0;
      return { ok: true, app: { id: "hanbai-mix", icon: kind === "mix" ? "🎲" : "💪", title: kind === "mix" ? "まぜて出題" : "苦手だけ", sub: "", host: good[0].app.host, ranks: good[0].app.ranks, stages: got.map(function (x) { return JSON.parse(JSON.stringify(x.st)); }) } };
    });
  }
  function noneHtml() {
    return '<div class="card center"><div class="big">💪</div><h1>苦手な問題は、いまは0問！</h1><p class="lead">えらんだ時代で、正答率が80%に届いていない問題はないよ。まちがえた問題があると、ここに出るよ。</p>' +
      '<a class="btn main" style="text-decoration:none" href="play.html?mix=mix&era=' + ERAS.join(",") + "&n=" + N + '">🎲 ランダムで' + N + '問やる</a><a class="btn sub" style="text-decoration:none" href="' + HOME + '">↩️ もどる</a></div>';
  }

  /* ---------- エンジン（engine.js）の画面を、1問ずつの形に変える。engine.js のあとで1回だけ呼ぶ ---------- */
  function hook() {
    var HEAD = window.header, SKIP = window.skipIntro, FINAL = window.finalScreen, $ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
    var ic = KIND === "mix" ? "🎲" : "💪";
    /* 問題は毎回くじで決まるので、再読み込みしたら新しく始める */
    window.snapSave = function () { }; window.saveBest = function () { }; snapClear();
    window.header = function () {
      HEAD(); if (!S) return;
      var p = topEl.querySelector(".pill"), h = topEl.querySelector(".home"), st = APP.stages[S.si];
      pfill.style.width = ((S.pi + S.done / S.count) / S.plan.length * 100) + "%";
      p.textContent = ic + " " + (S.pi + 1) + " / " + S.plan.length + "問め　" + st.name.replace(/】.*$/, "】"); h.title = "やめてもどる"; h.setAttribute("aria-label", "やめてもどる");
    };
    window.goTitle = leave;
    window.skipIntro = function () {
      SKIP(); var d = app.querySelector(".stnote"); if (!d) return;
      if (S.pi || !few) d.remove(); else d.innerHTML = '<p class="small" style="font-weight:800;margin:0 0 8px">💪 苦手な問題は、いまは全部で' + few + "問。全部出すよ。</p>";
    };
    window.stageEnd = function () { if (S.pi === S.plan.length - 1) finalScreen(); else { S.pi++; S.si = S.plan[S.pi]; stageIntro(); } };
    window.finalScreen = function () {
      FINAL(); var bs = $("#app>.btn"), back = bs[bs.length - 1], again = document.createElement("button"), miss = S.miss.length;
      bs.forEach(function (b) { if (/^まちがえたステージだけ/.test(b.textContent)) b.textContent = "まちがえた問題だけもう一度"; });
      again.className = "btn " + (miss ? "sub" : "main"); again.textContent = KIND === "mix" ? "🎲 ちがう問題でもう一回" : "💪 苦手だけでもう一回"; again.onclick = function () { again.disabled = true; again.textContent = "問題を集めています…"; restart(); };
      back.className = "btn sub"; back.textContent = "↩️ 時代えらびにもどる"; back.parentNode.insertBefore(again, back);
    };
    new MutationObserver(function () {
      if (!S) return; var last = S.pi >= S.plan.length - 1;
      $("#app .card .small").forEach(function (e) { var n = e.firstChild; if (n && n.nodeType === 3 && /^\s*1 \/ 1(?!\d)/.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(/^\s*1 \/ 1\s*/, ""); });
      $("#app .btn.main").forEach(function (b) { if (b.textContent === "ステージ結果へ ▶") b.textContent = last ? "結果発表へ ▶" : "次へ ▶"; });
    }).observe(app, { childList: true, subtree: true });
  }
  function start() { startRun(APP.stages.map(function (s, i) { return i; })); }
  function restart() {
    build(KIND).then(function (j) {
      if (j && j.none) { S = null; header(); app.innerHTML = noneHtml(); return toTop(); }
      if (!j || !j.ok) return location.reload(); /* 読めなかったわけは、開き直した画面が出す */
      APP.stages = j.app.stages; start();
    }).catch(function () { location.reload(); });
  }
  return { on: !!KIND, eras: ERAS, load: function (getEra) { GET = getEra; return build(KIND); }, noneHtml: noneHtml, hook: hook, start: start };
})();
