/* play.html?era=genshi：ログインを確かめて、その時代の問題を販売用GASから受け取ってから、ドリルを動かす。
   問題はこのタブを開いているあいだだけ持つ（sessionStorage。タブを閉じると消える） */
(function () {
  var ERA = "", REVIEW = false; try { var sp = new URLSearchParams(location.search); ERA = sp.get("era") || ""; REVIEW = sp.get("review") === "1"; } catch (e) {}
  if (REVIEW) { ERA = "review"; }
  window.ERA = ERA;
  try { if (!REVIEW) { var hb = document.getElementById("hub-back"); hb.href = "index.html#era-" + ERA; hb.textContent = "← 時代のページにもどる"; } } catch (e) {} window.DRILL_FILE = "drill-" + ERA + ".html";
  var app = document.getElementById("app");
  function msg(t) { app.innerHTML = '<div class="card center"><div class="big">📝</div><p class="lead">' + t + '</p><a class="btn sub" href="index.html" style="text-decoration:none">時代えらびにもどる</a></div>'; }
  if (!/^[a-z0-9]+$/.test(ERA)) return msg("時代がえらばれていません。");
  /* 相談役でまちがえた問題：場面ごと解き直すので、相談役の画面（sim.html?id=…&review=1）で開く */
  function simReview() {
    var L = window.HUBKIT && HUBKIT.lists ? HUBKIT.lists().wrong : [], by = {}, ids = [];
    L.forEach(function (x) {
      var m = /^hanbai-((?:sim-[a-z0-9]+)|(?:[a-z0-9]+-soudan))$/.exec(x.g || ""); if (!m) return;
      var o = by[m[1]]; if (!o) { o = by[m[1]] = { t: "", n: 0, rest: 0 }; ids.push(m[1]); }
      if (x.t) o.t = x.t; if (x.rest) o.rest++; else o.n++;
    });
    if (!ids.length) return "";
    var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
    return '<div class="card" id="simrv" style="margin-bottom:16px"><h2 style="margin-top:0">相談役の復習</h2>' + ids.map(function (id) {
      var o = by[id], sub = (o.n ? o.n + "問" : "") + (o.rest ? (o.n ? "　" : "") + "⏳ ひと休み中 " + o.rest + "問" : "");
      return '<a class="stagebtn" style="text-decoration:none' + (o.n ? '" href="sim.html?id=' + id + '&review=1"' : ';opacity:.6"') + '><span class="ic"><img src="img/soudanyaku.svg" alt="" style="width:30px;height:30px;display:block"></span><span>' + esc(o.t || "相談役").replace(/ ?～.*$/, "") + '</span><span class="st">' + sub + '</span></a>';
    }).join("") + '</div>';
  }
  /* 復習：1回目でまちがえた問題（hubkit.js の記録）を、買った時代のドリルからさがして1つのドリルにする */
  function buildReview() {
    var L = window.HUBKIT && HUBKIT.lists ? HUBKIT.lists() : { wrong: [] };
    var want = {}, eras = [];
    L.wrong.forEach(function (x) { var m = /^hanbai-drill-([a-z0-9]+)(?:-[a-z]+)?$/.exec(x.g || ""); if (!m || x.rest) return; want[x.key] = 1; if (eras.indexOf(m[1]) < 0) eras.push(m[1]); });
    if (!eras.length) return Promise.resolve({ ok: true, empty: "まちがえた問題はありません。ドリルと相談役で1回目にまちがえた問題が、ここに集まります。" });
    return Promise.all(eras.map(getEra)).then(function (rs) {
      if (!rs.some(function (j) { return j && j.ok; })) return rs[0]; // お試しが終わったときなど、どの時代も読めない
      var stages = [], first = null;
      rs.forEach(function (j, i) {
        if (!j || !j.ok) return; var A = j.app; first = first || A;
        A.stages.forEach(function (st) {
          if (!st.qs) return;
          /* ドリルは分野ごとに id が「hanbai-drill-<時代>-<分野>」になる（engine.js の DRILL_CAT） */
          var cat = window.CATS ? CATS.catOf("drill-" + eras[i] + ".html", st.name) : "", gid = A.id + (cat ? "-" + cat : "");
          var ks = HUBKIT.stageKeys(gid, st), qs = st.qs.filter(function (q, n) { return (ks[n] || []).some(function (k) { return want[k]; }); });
          if (!qs.length) return;
          var c = JSON.parse(JSON.stringify(st)); c.qs = qs; c._game = gid; c._sec = st.name; c._title = cat ? A.title.replace("分野別ドリル", CATS.info(cat).name + "ドリル") : A.title;
          c.name = A.title.replace(/ ?分野別ドリル$/, "") + "：" + st.name; stages.push(c);
        });
      });
      var over = rs.filter(function (j) { return j && j.err === "limit"; })[0]; if (!stages.length && over) return over; // 上限で読めなかった時代があるときは「ありません」と言わない
      if (!stages.length) return { ok: true, empty: "まちがえた問題はありません。ドリルと相談役で1回目にまちがえた問題が、ここに集まります。" };
      var n = stages.reduce(function (a, s) { return a + s.qs.length; }, 0);
      return { ok: true, app: { id: "hanbai-review", icon: "🔁", title: "復習", sub: "1回目でまちがえた問題 " + n + "問<br>復習で1回目に正解すると、コインがもらえるよ",
        host: { face: "🦉", name: "復習の先生", say: "まちがえた問題をもう一度。思い出せたら、おまけのコインもあるよ！" }, ranks: first.ranks, stages: stages } };
    });
  }
  if (!HANBAI.ready()) return msg("ただいま準備中です。");
  if (!HANBAI.loggedIn()) { location.replace("index.html"); return; }
  app.innerHTML = '<div class="card center"><div class="big">⏳</div><p class="lead">問題をよみこんでいます…</p></div>';
  function getEra(e) {
    var CK = "hanbai-era-" + e, c = null;
    try { c = JSON.parse(sessionStorage.getItem(CK) || "null"); } catch (x) {}
    if (c) return Promise.resolve({ ok: true, app: c });
    return HANBAI.call("era", { era: e }).then(function (j) { if (j && j.ok) try { sessionStorage.setItem(CK, JSON.stringify(j.app)); } catch (x) {} return j; });
  }
  (REVIEW ? buildReview() : getEra(ERA)).then(function (j) {
    if (!j || !j.ok) {
      var why = { login: "もう一度ログインしてください。", locked: "この時代を遊ぶには、申し込みがいります。相棒とカードの記録は、消えずに残っています。", soon: "この時代は準備中です。", limit: j && j.err === "limit" ? HANBAI.limitMsg() : "" };
      if (j && j.err === "login") { location.replace("index.html"); return; }
      return msg((j && why[j.err]) || "よみこめませんでした。時間をおいてもう一度ためしてください。");
    }
    var sr = REVIEW ? simReview() : "";
    if (j.empty && sr) { app.innerHTML = sr; return; }
    if (j.empty) return msg(j.empty);
    if (sr) document.addEventListener("engine-ready", function () {
      var f = window.goTitle, put = function () { if (!document.getElementById("simrv")) app.insertAdjacentHTML("afterbegin", simReview()); };
      window.goTitle = function () { var r = f.apply(this, arguments); put(); return r; }; put();
    });
    if (REVIEW) { try { delete window.CATS; } catch (e) { window.CATS = undefined; } }
    window.APP_DATA = dropPhotos(j.app);
    document.title = j.app.title;
    var s = document.createElement("script"); s.src = "engine.js"; s.onload = function () {
      var t = document.createElement("script"); t.src = "tf.js"; t.onload = function () { window.ENGINE_OK = true; document.dispatchEvent(new Event("engine-ready")); }; document.body.appendChild(t);
    }; document.body.appendChild(s);
  }).catch(function () { msg("通信できませんでした。インターネットにつながっているか確かめてください。"); });
})();
