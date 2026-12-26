/* まぜて出題（2026-12-23 木野さん。もとはゲーム館の sougou.html?mode=mix|nigate&go=1）：
     play.html?mix=mix&era=asuka,nara&n=5     … ランダム
     play.html?mix=nigate&era=asuka,nara&n=5  … 苦手だけ（1回目の正答率が低い問題を、年代順に。足りない分はランダムにえらぶ。2026-12-25 木野さん）
   えらんだ時代から1問ずつ出し、最後にまとめて結果を出す。出せるのは、その人が遊べる時代だけ（GAS が決める）。
   1日に新しく開ける回数をむだに使わないように、要る時代の問題だけを受けとる。
   記録は、もとの時代・分野・ステージの問題として残る（正答率・復習・コインが続く）。
   難問・地図・写真の問題は出さない */
window.MIX = (function () {
  var P = {}; try { new URLSearchParams(location.search).forEach(function (v, k) { P[k] = v; }); } catch (e) { }
  var KIND = P.mix === "mix" || P.mix === "nigate" ? P.mix : "", N = [5, 10, 15].indexOf(+P.n) >= 0 ? +P.n : 5;
  var ERAS = (P.era || "").split(",").filter(function (e, i, a) { return /^[a-z0-9]+$/.test(e) && a.indexOf(e) === i; });
  var HOME = "index.html", C = window.CATS, GET = null;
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
      st.qs.forEach(function (q, i) {
        if (q.off || q.img) return;
        var one = Object.assign({}, st, { name: head + st.name, qs: [q], _all: st.qs, _game: gid, _sec: st._sec || st.name, _title: title, relay: false, chain: null, _e: JUNBAN_ALL.eras.indexOf(era), _yr: JUNBAN_ALL.year(A.id, st.name, i) });
        var ans = st.type === "pick" ? q.opts && q.opts[q.ans] : st.type === "type" ? q.ans && q.ans[0] : "";
        /* 記録の key は、もとのステージの問題全部を見て決まる（同じ問題文が2つあるときは、選択肢もつく） */
        out.push({ era: era, cat: cat, st: one, ans: String(ans || "").replace(/（[^）]*）$/, ""), key: function () { return HUBKIT.stageKeys(gid, st)[st.qs.indexOf(q)] || []; } });
      });
    });
    return out;
  }
  /* ランダム：時代をかたよりなく回し、時代の中では分野→問題の順にくじを引く。同じ答えは1回だけ */
  function pickMix(pool, n, used) {
    var bag = {}, out = [], es = [];
    pool.forEach(function (x) { var b = bag[x.era] = bag[x.era] || {}; (b[x.cat] = b[x.cat] || []).push(x); });
    Object.keys(bag).forEach(function (e) { Object.keys(bag[e]).forEach(function (c) { bag[e][c] = shuffle(bag[e][c]); }); });
    function cats(e) { return Object.keys(bag[e]).filter(function (c) { return bag[e][c].length; }); }
    while (out.length < n) {
      if (!es.length) es = shuffle(Object.keys(bag).filter(function (e) { return cats(e).length; }));
      if (!es.length) break;
      var e = es.pop(), cs;
      while ((cs = cats(e)).length) { var x = bag[e][shuffle(cs)[0]].pop(); if (x.ans && used[x.ans]) continue; used[x.ans] = 1; out.push(x); break; }
    }
    return out;
  }
  /* 1回でもまちがえたことのある問題（この端末の記録から）を、正答率の低い順に [key, 時代, 正答率] */
  function weak() {
    var all = HUBKIT.lists().all, o = [];
    Object.keys(all).forEach(function (k) {
      var m = /^hanbai-drill-([a-z0-9]+)(?:-[a-z]+)?\|/.exec(k), x = all[k], r = x.fn ? Math.max(0, x.fn - (x.fmiss || 0)) / x.fn : 1;
      if (m && ERAS.indexOf(m[1]) >= 0 && r < 1) o.push([k, m[1], r]);
    });
    return shuffle(o).sort(function (a, b) { return a[2] - b[2]; });
  }

  /* 時代の問題を受けとる。got[時代]＝問題の一覧（読めなかった時代は []）。why＝読めなかったわけ */
  function need(eras, got, why) {
    return Promise.all(eras.filter(function (e) { return !got[e]; }).map(function (e) {
      return GET(e).then(function (j) { if (j && j.ok) { got[e] = poolOf(j.app, e); BASE = BASE || j.app; } else { got[e] = []; why.push(j); } });
    }));
  }
  function flat(got) { return [].concat.apply([], Object.keys(got).map(function (e) { return got[e]; })); }
  /* 苦手だけ（2026-12-23 木野さん「苦手は正答率のワーストをその数だけ。解答データが少ない場合はなんでもランダムで入れて、挑戦させてあげたい」） */
  function worst(got, why) {
    var W = weak(), used = {}, out = [];
    function eras(list) { return list.map(function (w) { return w[1]; }).filter(function (e, i, a) { return a.indexOf(e) === i; }); }
    function choose(list) {
      var by = {}; used = {}; out = [];
      flat(got).forEach(function (x) { x.key().forEach(function (k) { by[k] = x; }); });
      list.forEach(function (w) { var x = by[w[0]]; if (!x || out.length >= N || out.indexOf(x) >= 0 || x.ans && used[x.ans]) return; if (x.ans) used[x.ans] = 1; out.push(x); });
    }
    /* 記録には、ここで出さない問題（地図など）も入っている。少し多めに見て、足りなければ残りの時代も受けとる */
    var top = W.slice(0, N * 2);
    return need(eras(top), got, why).then(function () { choose(top); if (out.length < N && W.length > top.length) return need(eras(W), got, why).then(function () { choose(W); }); }).then(function () {
      var rest = N - out.length; if (rest <= 0) return out;
      return need(shuffle(ERAS).slice(0, rest), got, why).then(function () {
        var fill = pickMix(flat(got).filter(function (x) { return out.indexOf(x) < 0; }), rest, used); fill.forEach(function (x) { x.fill = true; });
        return out.concat(fill);
      });
    });
  }
  var BASE = null;
  /* 1回分の問題を作る。返り値は play-loader.js の getEra と同じ形（app か、読めなかったわけ） */
  function build(kind) {
    var got = {}, why = [];
    var job = kind === "nigate" ? worst(got, why) : need(shuffle(ERAS).slice(0, N), got, why).then(function () { return pickMix(flat(got), N, {}); });
    return job.then(function (list) {
      if (!list.length) return why[0] || { ok: false };
      return { ok: true, app: { id: "hanbai-mix", icon: kind === "mix" ? "🎲" : "💪", title: kind === "mix" ? "まぜて出題" : "苦手だけ", sub: "", host: BASE.host, ranks: BASE.ranks,
        stages: (kind === "mix" ? function (a) { return a; } : JUNBAN_ALL.stages)(shuffle(list).map(function (x) { var s = JSON.parse(JSON.stringify(x.st)); if (x.fill) s._fill = 1; return s; })) } };
    });
  }

  /* ---------- エンジン（engine.js）の画面を、1問ずつの形に変える。engine.js のあとで1回だけ呼ぶ ---------- */
  function hook() {
    one({
      ic: KIND === "mix" ? "🎲" : "💪", leave: leave, back: "↩️ 時代えらびにもどる",
      note: function () {
        var f = KIND === "nigate" && !S.pi ? APP.stages.filter(function (x) { return x._fill; }).length : 0, w = APP.stages.length - f;
        return f ? '<p class="small" style="font-weight:800;margin:0 0 8px">💪 ' + (w ? "苦手な問題が" + w + "問。あとの" + f + "問は、ほかの問題からランダムで出すよ。" : "まだ苦手な問題がないので、ランダムで出すよ。") + "</p>" : "";
      },
      again: KIND === "mix" ? "🎲 ちがう問題でもう一回" : "💪 苦手だけでもう一回", restart: restart
    });
  }
  /* 言葉の問題（kotoba.js）も使う。ic：上に出す絵文字、leave：やめたとき・もどるとき、back：終わりの画面のもどるボタンの文、
     note()：はじめの問題の上に出す文（"" なら出さない、null なら、いつもの「あそびかた」のまま）、again・restart：もう一回のボタン（なくてもよい） */
  function one(o) {
    var HEAD = window.header, SKIP = window.skipIntro, FINAL = window.finalScreen, $ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
    var ic = o.ic;
    /* 問題は毎回くじで決まるので、再読み込みしたら新しく始める */
    window.snapSave = function () { }; window.saveBest = function () { }; snapClear();
    window.header = function () {
      HEAD(); if (!S) return;
      var p = topEl.querySelector(".pill"), h = topEl.querySelector(".home"), st = APP.stages[S.si];
      pfill.style.width = ((S.pi + S.done / S.count) / S.plan.length * 100) + "%";
      p.textContent = ic + " " + (S.pi + 1) + " / " + S.plan.length + "問め　" + st.name.replace(/】.*$/, "】"); h.title = "やめてもどる"; h.setAttribute("aria-label", "やめてもどる");
    };
    window.goTitle = o.leave;
    window.skipIntro = function () {
      SKIP(); var d = app.querySelector(".stnote"); if (!d) return;
      var t = o.note(); if (t === "") d.remove(); else if (t) d.innerHTML = t;
    };
    window.stageEnd = function () { if (S.pi === S.plan.length - 1) finalScreen(); else { S.pi++; S.si = S.plan[S.pi]; stageIntro(); } };
    window.finalScreen = function () {
      FINAL(); var bs = $("#app>.btn"), back = bs[bs.length - 1], again = document.createElement("button"), miss = S.miss.length;
      bs.forEach(function (b) { if (/^まちがえたステージだけ/.test(b.textContent)) b.textContent = "まちがえた問題だけもう一度"; });
      back.textContent = o.back; if (!o.again) return;
      again.className = "btn " + (miss ? "sub" : "main"); again.textContent = o.again; again.onclick = function () { again.disabled = true; again.textContent = "問題を集めています…"; o.restart(); };
      back.className = "btn sub"; back.parentNode.insertBefore(again, back);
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
      if (!j || !j.ok) return location.reload(); /* 読めなかったわけは、開き直した画面が出す */
      APP.stages = j.app.stages; start();
    }).catch(function () { location.reload(); });
  }
  return { on: !!KIND, eras: ERAS, load: function (getEra) { GET = getEra; return build(KIND); }, hook: hook, one: one, start: start };
})();
